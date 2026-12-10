"use client";

import { useEffect, useState } from "react";

// Grows from the trunk (bottom) up to the star.
const TREE = [
  "*",
  "/_\\",
  "/___\\",
  "/__*__\\",
  "/___*___\\",
  "/__*___*__\\",
  "/___*___*___\\",
  "|||",
];

const STEP_MS = 170;

export function TreeIntro({ onDone }: { onDone: () => void }) {
  const [revealed, setRevealed] = useState(0);

  // reveal bottom row first, star last — then wait for the tap
  useEffect(() => {
    if (revealed >= TREE.length) return;
    const t = setTimeout(() => setRevealed((r) => r + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [revealed]);

  const done = revealed >= TREE.length;

  // ENTER / SPACE also continues
  useEffect(() => {
    if (!done) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onDone();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [done, onDone]);

  return (
    <div
      className="card-in flex cursor-pointer flex-col items-center justify-center px-2 py-5 text-center select-none"
      onClick={onDone}
      title="แตะเพื่อข้าม"
    >
      <div className="text-[9px] tracking-[0.3em] text-[#00ff41]/45 sm:text-[10px]">
        JINGLE_TERMINAL_OS
      </div>

      <div className="mt-4 font-mono text-[12px] leading-[1.3] text-[#00ff41]/85 sm:mt-6 sm:text-[15px] sm:leading-[1.35]">
        {TREE.map((line, i) => {
          const order = TREE.length - 1 - i; // trunk = 0
          const shown = order < revealed;
          const isStar = i === 0;
          const isTrunk = i === TREE.length - 1;
          return (
            <div
              key={line + i}
              className={`whitespace-pre transition-opacity duration-200 ${
                shown ? "opacity-100" : "opacity-0"
              } ${isStar ? "glow text-[17px] text-[#ffd23f]" : ""} ${
                isTrunk ? "text-[#a0785a]/70" : ""
              }`}
            >
              {shown ? line : "\u00a0"}
            </div>
          );
        })}
      </div>

      <div
        className={`mt-6 text-[10px] tracking-[0.25em] transition-opacity duration-500 ${
          done ? "opacity-100 text-[#ffd23f]/80" : "opacity-0"
        }`}
      >
        MERRY BREWING · 2026
      </div>

      <div className="mt-6 h-9">
        {done ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDone();
            }}
            className="animate-pulse rounded border border-[#00ff41]/40 bg-[#00ff41]/5 px-5 py-2.5 text-[11px] tracking-[0.2em] text-[#00ff41]/85 transition-colors hover:bg-[#00ff41]/15"
          >
            [ TAP TO CONTINUE ]
          </button>
        ) : (
          <div className="text-[9px] tracking-[0.2em] text-[#00ff41]/25">GROWING...</div>
        )}
      </div>

      <div className="mt-3 text-[9px] tracking-[0.18em] text-[#00ff41]/20">
        ENTER / SPACE ก็ได้
      </div>
    </div>
  );
}
