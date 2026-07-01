"use client";

import { Suspense, useState } from "react";
import { useFormStatus } from "react-dom";
import { useSearchParams } from "next/navigation";
import { login, signup } from "./actions";
import Starfield from "@/components/Starfield";

function SubmitButton({ isLogin }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      formAction={isLogin ? login : signup}
      disabled={pending}
      className="bg-[var(--color-accent)] text-[var(--color-space-black)] font-bold py-3 rounded-xl hover:brightness-110 active:scale-[0.98] transition-all disabled:opacity-50"
    >
      {pending
        ? "Processing..."
        : isLogin
          ? "Enter Zero-G"
          : "Create Account"}
    </button>
  );
}

function LoginForm() {
  const [isLogin, setIsLogin] = useState(true);

  const searchParams = useSearchParams();
  const error = searchParams.get("error");
  const message = searchParams.get("message");

  return (
    <div className="relative min-h-screen flex flex-col items-center justify-center overflow-hidden">
      <Starfield />

      <main className="relative z-10 w-full max-w-md mx-auto px-6 py-12">
        <header className="text-center mb-10">
          <h1 className="text-4xl font-bold tracking-tight mb-2">
            <span className="bg-gradient-to-r from-[var(--color-accent)] via-cyan-300 to-blue-400 bg-clip-text text-transparent">
              Zero-G
            </span>
            <span className="text-white/90 ml-2">
              Journal
            </span>
          </h1>
          <p className="text-xs text-[var(--color-text-sub)] tracking-widest uppercase">
            Authentication Module
          </p>
        </header>

        <div className="bg-[var(--color-space-panel)] backdrop-blur-xl border border-white/10 rounded-2xl p-8 shadow-2xl animate-float-up">
          <form className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-[var(--color-text-sub)] uppercase tracking-wider ml-1">
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                required
                placeholder="example@space.com"
                className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[var(--color-accent)]/50 transition-all"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-[var(--color-text-sub)] uppercase tracking-wider ml-1">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                required
                minLength={6}
                placeholder="••••••••"
                className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-[var(--color-accent)]/50 transition-all"
              />
            </div>

            {error && (
              <div className="text-[10px] text-red-400 bg-red-500/10 border border-red-500/20 rounded-lg p-3 text-center">
                {decodeURIComponent(error)}
              </div>
            )}

            {message && (
              <div className="text-[10px] text-[var(--color-accent)] bg-[var(--color-accent)]/10 border border-[var(--color-accent)]/20 rounded-lg p-3 text-center">
                {decodeURIComponent(message)}
              </div>
            )}

            <div className="flex flex-col gap-3 mt-4">
              <SubmitButton isLogin={isLogin} />

              <button
                type="button"
                onClick={() => setIsLogin(!isLogin)}
                className="text-xs text-[var(--color-text-sub)] hover:text-white transition-colors py-2"
              >
                {isLogin
                  ? "Don't have an account? Sign up"
                  : "Already have an account? Log in"}
              </button>
            </div>
          </form>
        </div>

        <footer className="text-center mt-8">
          <p className="text-[10px] text-[var(--color-text-sub)]/30 tracking-wider uppercase">
            Encrypted Memory Pipeline
          </p>
        </footer>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#050505]" />
      }
    >
      <LoginForm />
    </Suspense>
  );
}
