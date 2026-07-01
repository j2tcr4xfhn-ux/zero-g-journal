import { createClient } from "@/utils/supabase/server";
import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// 日本語音声の書き起こしモデル。
// 旧 gemini-1.5-flash は日本語STTの精度が低く（聞き取れず創作しがち）使い物にならなかったため、
// 2.5系へ更新。さらに精度が欲しければ "gemini-2.5-pro" に上げる。
const STT_MODEL = "gemini-2.5-flash";
// 整形・分析・問いかけ生成モデル。
const ANALYSIS_MODEL = "gemini-2.5-flash";

// ── 濫用・コスト制御 ───────────────────────────────
const TEXT_MAX_CHARS = 4000; // テキスト入力の上限
const AUDIO_MAX_BYTES = 10 * 1024 * 1024; // 音声10MB上限
const DAILY_ENTRY_LIMIT = 50; // 1ユーザー1日あたりの記録上限
const AI_TIMEOUT_MS = 60000; // AI呼び出しのタイムアウト

// AI呼び出しが遅延/ハングしてもハンドラを必ず返すためのタイムアウトラッパー。
function withTimeout(promise, ms, label) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(
      () => reject(new Error(`${label}_TIMEOUT`)),
      ms
    );
  });
  return Promise.race([promise, timeout]).finally(
    () => clearTimeout(timer)
  );
}

// entries への保存。advice 列が未マイグレーションの環境でも壊れないよう、
// advice 起因のエラー時は advice を外して再試行する。
async function insertEntry(supabase, row) {
  let { error } = await supabase
    .from("entries")
    .insert(row);
  if (
    error &&
    /advice/i.test(error.message || "")
  ) {
    const { advice, ...rest } = row;
    ({ error } = await supabase
      .from("entries")
      .insert(rest));
  }
  return error;
}

export async function GET(req) {
  const supabase = await createClient();
  const { searchParams } = new URL(req.url);
  const isListAll =
    searchParams.get("all") === "true";

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );

    if (isListAll) {
      // 履歴一覧の取得
      const {
        data: allEntries,
        error: listError,
      } = await supabase
        .from("entries")
        .select(
          "id, created_at, cleaned_text, summary, sentiment_score"
        )
        .eq("user_id", user.id)
        .order("created_at", {
          ascending: false,
        });

      if (listError) throw listError;
      return Response.json({
        entries: allEntries,
      });
    }

    // 1. Get latest entry and question
    const { data: latest, error: latestError } =
      await supabase
        .from("entries")
        .select("cleaned_text, ai_question")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

    // 2. Get last 30 entries for the chart
    const { data: history } = await supabase
      .from("entries")
      .select("created_at, sentiment_score")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .limit(30);

    const moodHistory =
      history?.map((h) => ({
        date: new Date(
          h.created_at
        ).toLocaleDateString("ja-JP", {
          month: "short",
          day: "numeric",
        }),
        score: h.sentiment_score || 0,
      })) || [];

    if (
      latestError &&
      latestError.code !== "PGRST116"
    )
      throw latestError;

    return Response.json({
      content:
        latest?.cleaned_text ||
        "まだ記録がありません。",
      question:
        latest?.ai_question ||
        "あなたの最初の記憶を記録しましょう。今の感情はどうですか？",
      moodHistory,
    });
  } catch (error) {
    console.error("GET Error:", error);
    return Response.json(
      { error: error.message },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  const supabase = await createClient();

  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user)
      return Response.json(
        { error: "Unauthorized" },
        { status: 401 }
      );

    const formData = await req.formData();
    const text = formData.get("text");
    const audioFile = formData.get("audio"); // File object (blob)

    // 入力サイズ上限（コスト/メモリ膨張の防止）
    if (
      typeof text === "string" &&
      text.length > TEXT_MAX_CHARS
    ) {
      return Response.json(
        {
          error: `テキストが長すぎます（${TEXT_MAX_CHARS}字まで）。`,
        },
        { status: 400 }
      );
    }
    if (
      audioFile &&
      audioFile.size > AUDIO_MAX_BYTES
    ) {
      return Response.json(
        {
          error:
            "音声が大きすぎます（10MBまで）。短く録音してください。",
        },
        { status: 400 }
      );
    }

    // 1日あたりのレート制限（新テーブル不要：当日の作成件数で判定）
    const startOfDay = new Date();
    startOfDay.setHours(0, 0, 0, 0);
    const { count: todayCount } = await supabase
      .from("entries")
      .select("id", {
        count: "exact",
        head: true,
      })
      .eq("user_id", user.id)
      .gte(
        "created_at",
        startOfDay.toISOString()
      );
    if ((todayCount ?? 0) >= DAILY_ENTRY_LIMIT) {
      return Response.json(
        {
          error:
            "本日の記録上限に達しました。また明日お試しください。",
        },
        { status: 429 }
      );
    }

    let inputContent = text;

    // 1. If audio is provided, use Gemini to transcribe
    if (audioFile) {
      const buffer = Buffer.from(
        await audioFile.arrayBuffer()
      );
      const audioPart = {
        inlineData: {
          data: buffer.toString("base64"),
          mimeType: audioFile.type,
        },
      };

      const transcribeResponse =
        await withTimeout(
          ai.models.generateContent({
          model: STT_MODEL,
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: [
                    "あなたは日本語の音声書き起こしエンジンです。以下の音声を、話された通りに正確な日本語で書き起こしてください。",
                    "- 実際に聞こえた内容だけを書き起こすこと。推測・創作・要約・翻訳は絶対にしない。",
                    "- フィラー（えー、あのー、えっと等）は除去してよい。",
                    "- 聞き取れない箇所は無理に文章を作らず、聞き取れた部分のみ出力する。",
                    "- 出力は書き起こしたテキストのみ。前置きや説明は不要。",
                  ].join("\n"),
                },
                audioPart,
              ],
            },
          ],
          }),
          AI_TIMEOUT_MS,
          "TRANSCRIBE"
        );
      inputContent = (transcribeResponse.text || "").trim();
    }

    if (!inputContent)
      return Response.json(
        { error: "Input is required" },
        { status: 400 }
      );

    // 2. Generate embedding
    const embeddingResponse =
      await ai.models.embedContent({
        model: "text-embedding-004",
        contents: inputContent,
      });
    const embedding =
      embeddingResponse.embeddings[0].values;

    // 3. Vector search
    const { data: pastEntries } =
      await supabase.rpc("match_entries", {
        query_embedding: embedding,
        match_threshold: 0.5,
        match_count: 3,
        p_user_id: user.id,
      });

    const contextText = pastEntries?.length
      ? pastEntries
          .map((e) => `- ${e.cleaned_text}`)
          .join("\n")
      : "過去の関連する記憶はありません。";

    // 3.5 「なりたい自分／長期目標」を取得（未来の自分の素材）。
    // goals 未マイグレーションでも data=null になるだけで壊れない。
    const { data: goalRow } = await supabase
      .from("goals")
      .select("content")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    const goalContent = goalRow?.content || null;

    // 4. Gemini Analysis (Sentiment / Summary / Pullback)
    const prompt = `
あなたはユーザーの自己解析を支えるAIです。さらに、ユーザーが設定した「なりたい自分／長期目標」を体現した“未来の自分”として、今日の記録を踏まえた引き戻しの一言を返します。
以下を元に、JSON形式で6項目を生成してください。

1. cleanedText: ユーザーの現在の入力を、簡潔で整理された日記の文章（一人称）に整形したもの。
2. summary: 今回の内容を象徴する「15文字以内の一行要約」。履歴一覧のタイトルに使う。
3. advice: 過去の記憶との比較や、今回の記録から読み取れるパターン・気づき（AI視点）。
4. aiQuestion: 次回の深掘りのための問いかけ（1文）。
5. sentimentScore: 感情スコア。-1.0 (非常にネガティブ) 〜 1.0 (非常にポジティブ) の数値。
6. pullback: 「なりたい自分／長期目標」を体現した“未来の自分”から、今日の記録を踏まえて現在のあなたを目標へ引き戻す、温かく具体的な一言（1〜2文）。説教くさくせず本人の価値観に寄り添う。目標が「（未設定）」の場合は空文字 "" にする。

なりたい自分／長期目標:
${goalContent || "（未設定）"}

ユーザーの現在の入力:
${inputContent}

過去の関連する入力:
${contextText}

出力は必ず以下のJSON形式のみとしてください。
{
  "cleanedText": "...",
  "summary": "...",
  "advice": "...",
  "aiQuestion": "...",
  "sentimentScore": 0.5,
  "pullback": "..."
}`;

    const chatResponse = await withTimeout(
      ai.models.generateContent({
        model: ANALYSIS_MODEL,
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      }),
      AI_TIMEOUT_MS,
      "ANALYSIS"
    );

    let aiResult;
    try {
      aiResult = JSON.parse(chatResponse.text);
    } catch {
      return Response.json(
        {
          error:
            "AI応答の解析に失敗しました。もう一度お試しください。",
        },
        { status: 502 }
      );
    }

    // 5. Save to Supabase（advice列が未マイグレーションでも壊れないよう防御）
    const insertError = await insertEntry(
      supabase,
      {
        user_id: user.id,
        cleaned_text: aiResult.cleanedText,
        summary: aiResult.summary,
        ai_question: aiResult.aiQuestion,
        advice: aiResult.advice,
        embedding: embedding,
        sentiment_score: aiResult.sentimentScore,
      }
    );

    if (insertError) throw insertError;

    return Response.json({
      advice: aiResult.advice,
      question: aiResult.aiQuestion,
      sentiment: aiResult.sentimentScore,
      pullback: aiResult.pullback || "",
    });
  } catch (error) {
    console.error("POST Error:", error);
    const isTimeout = String(
      error?.message || ""
    ).includes("_TIMEOUT");
    return Response.json(
      {
        error: isTimeout
          ? "AIの応答がタイムアウトしました。時間をおいて再度お試しください。"
          : "処理に失敗しました。時間をおいて再度お試しください。",
      },
      { status: isTimeout ? 504 : 500 }
    );
  }
}
