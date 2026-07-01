"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";

export default function MoodChart({ data }) {
  if (!data || data.length === 0) return null;

  return (
    <div className="w-full h-32 mt-4 bg-white/[0.03] backdrop-blur-md border border-white/5 rounded-2xl p-4 animate-fade-in">
      <h3 className="text-[10px] text-[var(--color-text-sub)] uppercase tracking-widest mb-2 text-center">
        Mental Orbit (Last 30 Entries)
      </h3>
      <ResponsiveContainer
        width="100%"
        height="100%"
      >
        <LineChart data={data}>
          <XAxis dataKey="date" hide />
          <YAxis domain={[-1, 1]} hide />
          <Tooltip
            content={({ active, payload }) => {
              if (
                active &&
                payload &&
                payload.length
              ) {
                return (
                  <div className="bg-[var(--color-space-panel)] border border-white/10 px-2 py-1 rounded text-[10px] text-white">
                    {payload[0].value.toFixed(2)}
                  </div>
                );
              }
              return null;
            }}
          />
          <ReferenceLine
            y={0}
            stroke="rgba(255,255,255,0.1)"
            strokeDasharray="3 3"
          />
          <Line
            type="monotone"
            dataKey="score"
            stroke="var(--color-accent)"
            strokeWidth={2}
            dot={{
              r: 2,
              fill: "var(--color-accent)",
            }}
            activeDot={{ r: 4, strokeWidth: 0 }}
            animationDuration={2000}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
