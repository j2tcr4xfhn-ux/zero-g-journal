"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

export async function login(formData) {
  const supabase = await createClient();

  const email = formData.get("email");
  const password = formData.get("password");

  const { error } =
    await supabase.auth.signInWithPassword({
      email,
      password,
    });

  if (error) {
    return redirect(
      "/login?error=" +
        encodeURIComponent(error.message)
    );
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signup(formData) {
  const supabase = await createClient();

  const email = formData.get("email");
  const password = formData.get("password");

  const { error } = await supabase.auth.signUp({
    email,
    password,
  });

  if (error) {
    return redirect(
      "/login?error=" +
        encodeURIComponent(error.message)
    );
  }

  revalidatePath("/", "layout");
  redirect(
    "/login?message=" +
      encodeURIComponent(
        "確認メールを送信しました。メールボックスを確認してください。"
      )
  );
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
