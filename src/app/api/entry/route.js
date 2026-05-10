import { createClient } from '@supabase/supabase-js';
import { GoogleGenAI } from '@google/genai';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
);

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function GET() {
  try {
    const { data, error } = await supabase
      .from('entries')
      .select('cleaned_text, ai_question')
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (error) {
      if (error.code === 'PGRST116') {
        // No entries found
        return Response.json({
          content: 'まだ記録がありません。',
          question: 'あなたの最初の記憶を記録しましょう。今の感情はどうですか？'
        });
      }
      throw error;
    }

    return Response.json({
      content: data.cleaned_text,
      question: data.ai_question || '思考モジュール起動完了。'
    });
  } catch (error) {
    console.error('GET Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    const { text } = await req.json();
    if (!text) return Response.json({ error: 'Text is required' }, { status: 400 });

    // 1. Generate embedding for the input
    const embeddingResponse = await ai.models.embedContent({
      model: 'text-embedding-004',
      contents: text,
    });
    const embedding = embeddingResponse.embeddings[0].values;

    // 2. Vector search in Supabase
    // Note: requires a postgres function `match_entries` created in Supabase
    const { data: pastEntries, error: rpcError } = await supabase.rpc('match_entries', {
      query_embedding: embedding,
      match_threshold: 0.5,
      match_count: 3
    });

    if (rpcError) {
      console.warn('Vector search failed, might not be setup yet:', rpcError);
    }

    const contextText = pastEntries?.length
      ? pastEntries.map(e => \`- \${e.cleaned_text}\`).join('\\n')
      : '過去の関連する記憶はありません。';

    // 3. AI Processing with Gemini 1.5 Flash
    const prompt = \`
あなたはユーザーの自己解析を促すAIアシスタントです。
以下の「ユーザーの現在の入力」と「過去の関連する入力」を元に、JSON形式で以下の3つを生成してください。

1. cleanedText: ユーザーの現在の入力を、より簡潔で整理された日記の文章（一人称）に整形したもの。
2. advice: 過去の記憶との比較分析や、今回の記録から読み取れるパターンや気づきのフィードバック（AI視点）。
3. aiQuestion: 次回ユーザーがアプリを開いた際に投げかける、深掘りするための問いかけ（1文）。

ユーザーの現在の入力:
\${text}

過去の関連する入力:
\${contextText}

出力は必ず以下のJSON形式のみとしてください。
{
  "cleanedText": "...",
  "advice": "...",
  "aiQuestion": "..."
}\`;

    const chatResponse = await ai.models.generateContent({
      model: 'gemini-1.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json",
      }
    });

    const resultText = chatResponse.text;
    const aiResult = JSON.parse(resultText);

    // 4. Save to Supabase
    const { error: insertError } = await supabase
      .from('entries')
      .insert({
        cleaned_text: aiResult.cleanedText,
        ai_question: aiResult.aiQuestion,
        embedding: embedding
      });

    if (insertError) {
      console.error('Insert error:', insertError);
      throw insertError;
    }

    return Response.json({
      advice: aiResult.advice,
      question: aiResult.aiQuestion
    });

  } catch (error) {
    console.error('POST Error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
