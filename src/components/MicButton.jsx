"use client";

export default function MicButton({
  isRecording,
  onClick,
  disabled,
}) {
  return (
    <button
      id="mic-button"
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={
        isRecording
          ? "音声認識を停止"
          : "音声認識を開始"
      }
      className={`
        relative flex items-center justify-center
        w-14 h-14 rounded-full shrink-0
        transition-all duration-300 ease-out
        cursor-pointer
        active:scale-90
        disabled:opacity-40 disabled:cursor-not-allowed
        ${
          isRecording
            ? "bg-red-500/20 text-red-400 border border-red-500/50 glow-danger"
            : "bg-[var(--color-space-panel)] text-[var(--color-text-sub)] border border-white/10 hover:border-[var(--color-accent)]/40 hover:text-[var(--color-accent)]"
        }
      `}
    >
      {isRecording && (
        <>
          <span className="absolute inset-0 rounded-full bg-red-500/20 animate-pulse-ring" />
          <span
            className="absolute inset-0 rounded-full bg-red-500/10 animate-pulse-ring"
            style={{ animationDelay: "0.4s" }}
          />
        </>
      )}

      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="w-6 h-6 relative z-10"
      >
        {isRecording ? (
          <rect
            x="6"
            y="6"
            width="12"
            height="12"
            rx="2"
            fill="currentColor"
            stroke="none"
          />
        ) : (
          <>
            <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
            <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
            <line
              x1="12"
              x2="12"
              y1="19"
              y2="22"
            />
          </>
        )}
      </svg>
    </button>
  );
}
