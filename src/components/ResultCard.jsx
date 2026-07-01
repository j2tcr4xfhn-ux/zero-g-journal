"use client";

export default function ResultCard({ advice }) {
  if (!advice) return null;

  return (
    <div
      id="result-card"
      className="animate-slide-in bg-[var(--color-space-panel)] border-l-4 border-[var(--color-accent)] rounded-xl p-5 backdrop-blur-sm"
    >
      <div className="flex items-center gap-2 mb-3">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4"
        >
          <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10 10-4.5 10-10S17.5 2 12 2Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
        <span className="text-xs font-medium text-[var(--color-accent)] uppercase tracking-widest">
          Memory Recall
        </span>
      </div>
      <p className="text-sm leading-relaxed text-[var(--color-text-main)]/90 whitespace-pre-wrap">
        {advice}
      </p>
    </div>
  );
}
