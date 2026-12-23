"use client";

import { motion, useReducedMotion } from "motion/react";

interface AnimatedGroundProps {
  eventType?: "four" | "six" | "wicket" | "new_batter" | "ball";
  label?: string;
  runs: number;
  wickets: number;
  overs: string;
}

export function AnimatedGround({
  eventType = "ball",
  label = "",
  runs,
  wickets,
  overs,
}: AnimatedGroundProps) {
  const reduced = useReducedMotion();

  const ballAnimate = reduced
    ? { opacity: 1 }
    : eventType === "six"
      ? { opacity: [0, 1, 1], transform: ["translate(0px, 0px) scale(0.8)", "translate(90px, -70px) scale(1.4)", "translate(120px, -90px) scale(1)"] }
      : eventType === "four"
        ? { opacity: [0, 1, 1], transform: ["translate(0px, 0px)", "translate(110px, 15px)", "translate(115px, 18px)"] }
        : eventType === "wicket"
          ? { opacity: [1, 0.3, 1], transform: ["scale(1)", "scale(1.25)", "scale(1)"] }
          : { opacity: [0.5, 1], transform: ["translate(0px, -20px)", "translate(0px, 0px)"] };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-b from-emerald-950/60 to-slate-950 p-4">
      <div className="flex items-center justify-between">
        <div className="font-mono text-2xl font-black text-white">
          {runs}/{wickets}{" "}
          <span className="text-sm font-normal text-slate-400">({overs})</span>
        </div>
        {label && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              eventType === "wicket"
                ? "bg-rose-600 text-white"
                : eventType === "six"
                  ? "bg-emerald-500 text-slate-950"
                  : eventType === "four"
                    ? "bg-sky-500 text-slate-950"
                    : "bg-slate-800 text-slate-200"
            }`}
          >
            {label}
          </span>
        )}
      </div>

      <svg
        viewBox="0 0 320 140"
        className="mt-2 h-32 w-full"
        aria-label="Animated cricket ground"
      >
        {/* Outfield */}
        <ellipse
          cx="160"
          cy="70"
          rx="145"
          ry="60"
          fill="#064e3b"
          fillOpacity="0.45"
          stroke="#10b981"
          strokeOpacity="0.4"
          strokeWidth="2"
        />
        {/* 30-yard circle */}
        <ellipse
          cx="160"
          cy="70"
          rx="95"
          ry="40"
          fill="none"
          stroke="#34d399"
          strokeOpacity="0.25"
          strokeDasharray="4 4"
        />
        {/* Pitch */}
        <rect x="150" y="42" width="20" height="56" rx="2" fill="#d97706" fillOpacity="0.45" />
        {/* Stumps */}
        <line x1="156" y1="45" x2="164" y2="45" stroke="#f8fafc" strokeWidth="2" />
        <line x1="156" y1="95" x2="164" y2="95" stroke="#f8fafc" strokeWidth="2" />

        {/* Animated Ball */}
        <motion.circle
          key={`${runs}-${wickets}-${overs}-${label}`}
          cx="160"
          cy="70"
          r="5"
          fill={eventType === "wicket" ? "#f43f5e" : "#facc15"}
          animate={ballAnimate}
          transition={{ duration: 0.45 }}
        />
      </svg>
    </div>
  );
}
