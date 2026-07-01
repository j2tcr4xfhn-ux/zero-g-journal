import { createClient } from "@/utils/supabase/server";

const GOAL_MAX_CHARS = 500;

// 現在の「なりたい自分／長期目標」を取得
export async function GET() {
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

    const { data: goalRow } = await supabase
      .from("goals")
      .select("content, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    return Response.json({
      content: goalRow?.content || "",
    });
  } catch (error) {
    console.error("Goal GET Error:", error);
    return Response.json(
      { content: "" },
      { status: 200 }
    );
  }
}

// 「なりたい自分／長期目標」を保存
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
    const content = (
      formData.get("content") || ""
    )
      .toString()
      .trim();

    if (!content)
      return Response.json(
        { error: "目標を入力してください。" },
        { status: 400 }
      );
    if (content.length > GOAL_MAX_CHARS)
      return Response.json(
        {
          error: `目標が長すぎます（${GOAL_MAX_CHARS}字まで）。`,
        },
        { status: 400 }
      );

    const { error: insertError } = await supabase
      .from("goals")
      .insert({
        user_id: user.id,
        content,
      });

    if (insertError) throw insertError;

    return Response.json({ content });
  } catch (error) {
    console.error("Goal POST Error:", error);
    return Response.json(
      {
        error:
          "目標の保存に失敗しました。マイグレーション(goalsテーブル)が未適用の可能性があります。",
      },
      { status: 500 }
    );
  }
}
