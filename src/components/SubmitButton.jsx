"use client";

export default function SubmitButton({
  isLoading,
  disabled,
  onClick,
}) {
  return (
    <button
      id="submit-button"
      type="button"
      onClick={onClick}
      disabled={disabled || isLoading}
      className={`
        relative flex-1 h-14 rounded-xl
        font-semibold text-sm tracking-wide
        transition-all duration-300 ease-out
        cursor-pointer overflow-hidden
        active:scale-[0.97]
        disabled:cursor-not-allowed disabled:opacity-50
        ${
          isLoading
            ? "bg-[var(--color-accent-deep)]/60 text-white/70"
            : "bg-[var(--color-accent)] text-[var(--color-space-black)] hover:shadow-[0_0_30px_var(--color-accent-glow)] hover:brightness-110"
        }
      `}
    >
      {isLoading && (
        <span
          className="absolute inset-0 opacity-30"
          style={{
            background:
              "linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)",
            backgroundSize: "200% 100%",
            animation:
              "shimmer 1.5s linear infinite",
          }}
        />
      )}

      <span className="relative z-10 flex items-center justify-center gap-2">
        {isLoading ? (
          <>
            <svg
              className="w-4 h-4 animate-spin"
              viewBox="0 0 24 24"
              fill="none"
            >
              <circle
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="3"
                strokeDasharray="60"
                strokeDashoffset="15"
                strokeLinecap="round"
              />
            </svg>
            記憶をスキャン中...
          </>
        ) : (
          <>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4"
            >
              <path d="M22 2 11 13" />
              <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
            </svg>
            記憶を呼び出し、送信
          </>
        )}
      </span>
    </button>
  );
}
