import { createClient } from '@/utils/supabase/server';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function GET() {
  const supabase = await createClient();
  
  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    // 1. Get latest entry and question
    const { data: latest, error: latestError } = await supabase
      .from('entries')
      .select('cleaned_text, ai_question')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    // 2. Get last 7 days of sentiment for the chart
    const { data: history } = await supabase
      .from('entries')
      .select('created_at, sentiment_score')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(30);

    const moodHistory = history?.map(h => ({
      date: new Date(h.created_at).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' }),
      score: h.sentiment_score || 0
    })) || [];

    if (latestError && latestError.code !== 'PGRST116') throw latestError;

    return Response.json({
      content: latest?.cleaned_text || 'まだ記録がありません。',
      question: latest?.ai_question || 'あなたの最初の記憶を記録しましょう。今の感情はどうですか？',
      moodHistory
    });
  } catch (error) {
    console.error('GET Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  const supabase = await createClient();

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });

    const formData = await req.formData();
    const text = formData.get('text');
    const audioFile = formData.get('audio'); // File object (blob)

    let inputContent = text;

    // 1. If audio is provided, use Gemini to transcribe
    if (audioFile) {
      const buffer = Buffer.from(await audioFile.arrayBuffer());
      const audioPart = {
        inlineData: {
          data: buffer.toString('base64'),
          mimeType: audioFile.type,
        },
      };

      const transcribeResponse = await ai.models.generateContent({
        model: 'gemini-1.5-flash',
        contents: [
          { role: 'user', parts: [
            { text: '以下の音声を聞き取り、フィラー（えー、あのー等）を除去し、正確な日本語テキストとして書き起こしてください。出力はテキストのみにしてください。' },
            audioPart
          ]}
        ],
      });
      inputContent = transcribeResponse.text;
    }

    if (!inputContent) return Response.json({ error: 'Input is required' }, { status: 400 });

    // 2. Generate embedding
    const embeddingResponse = await ai.models.embedContent({
      model: 'text-embedding-004',
      contents: inputContent,
    });
    const embedding = embeddingResponse.embeddings[0].values;

    // 3. Vector search
    const { data: pastEntries } = await supabase.rpc('match_entries', {
      query_embedding: embedding,
      match_threshold: 0.5,
      match_count: 3,
      p_user_id: user.id
    });

    const contextText = pastEntries?.length
      ? pastEntries.map(e => `- ${e.cleaned_text}`).join('\n')
      : '過去の関連する記憶はありません。';

    // 4. Gemini Analysis (with Sentiment Score)
    const prompt = `
あなたはユーザーの自己解析を促すAIアシスタントです。
以下の「ユーザーの現在の入力」と「過去の関連する入力」を元に、JSON形式で以下の4つを生成してください。

1. cleanedText: ユーザーの現在の入力を、より簡潔で整理された日記の文章（一人称）に整形したもの。
2. advice: 過去の記憶との比較分析や、今回の記録から読み取れるパターンや気づきのフィードバック（AI視点）。
3. aiQuestion: 次回ユーザーがアプリを開いた際に投げかける、深掘りするための問いかけ（1文）。
4. sentimentScore: 入力の感情スコア。-1.0 (非常にネガティブ) から 1.0 (非常にポジティブ) の範囲の数値。

ユーザーの現在の入力:
${inputContent}

過去の関連する入力:
${contextText}

出力は必ず以下のJSON形式のみとしてください。
{
  "cleanedText": "...",
  "advice": "...",
  "aiQuestion": "...",
  "sentimentScore": 0.5
}`;

    const chatResponse = await ai.models.generateContent({
      model: 'gemini-1.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const aiResult = JSON.parse(chatResponse.text);

    // 5. Save to Supabase
    const { error: insertError } = await supabase
      .from('entries')
      .insert({
        user_id: user.id,
        cleaned_text: aiResult.cleanedText,
        ai_question: aiResult.aiQuestion,
        embedding: embedding,
        sentiment_score: aiResult.sentimentScore
      });

    if (insertError) throw insertError;

    return Response.json({
      advice: aiResult.advice,
      question: aiResult.aiQuestion,
      sentiment: aiResult.sentimentScore
    });

  } catch (error) {
    console.error('POST Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
