"use client";

import { useEffect, useRef, useState } from "react";
import { SCORE_FIELDS, type TasteScores } from "../../lib/foundation";

/**
 * Cupping setup drawn in ASCII and revealed bottom-up, one row per tick —
 * the same 170ms rhythm as the Christmas tree intro.
 * Once complete the steam keeps breathing slowly.
 */

const STEP_MS = 170; // same speed as the tree intro

const STEAM_A = [
  "        (   )   (   )   (   )",
  "         (   )   (   )   (   )",
];
const STEAM_B = [
  "       (   )    (   )    (   )",
  "        (   )    (   )    (   )",
];

// top → bottom; revealed from the last line upward
const BODY = [
  "   __________________________________",
  "  /                                  \\",
  " |  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~    |",
  " |  ~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~    |      ___",
  "  \\                                  /    _/   \\_",
  "   \\________________________________/    |       |",
  "         \\____________________/           \\_____/",
  "        (______________________)",
];

const TOTAL_ROWS = BODY.length + STEAM_A.length;

export function CupArt({ onDone }: { onDone?: () => void }) {
  const [revealed, setRevealed] = useState(0);
  const [breath, setBreath] = useState(0);

  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  // grow bottom → top
  useEffect(() => {
    if (revealed >= TOTAL_ROWS) return;
    const t = setTimeout(() => setRevealed((r) => r + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [revealed]);

  const done = revealed >= TOTAL_ROWS;

  // steam breathing, only after the scene is complete
  useEffect(() => {
    if (!done) return;
    const t = setInterval(() => setBreath((b) => (b + 1) % 2), 900);
    return () => clearInterval(t);
  }, [done]);

  // no auto-advance: wait for a tap (Parkee, 2026-12-09)
  // keyboard skip
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onDoneRef.current?.();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const steam = breath === 0 ? STEAM_A : STEAM_B;
  // steam is the last thing to appear
  const steamRowsShown = Math.max(0, revealed - BODY.length);
  const bodyRowsShown = Math.min(revealed, BODY.length);

  return (
    <div
      className={`select-none rounded border border-[#00ff41]/15 bg-[#00ff41]/[0.03] py-6 text-center ${
        onDone ? "cursor-pointer" : ""
      }`}
      onClick={() => onDoneRef.current?.()}
      title={onDone ? "แตะเพื่อข้าม" : undefined}
    >
      <div className="text-[9px] tracking-[0.28em] text-[#00ff41]/35">CUPPING · SENSORY INTAKE</div>

      <pre className="mt-4 overflow-visible text-[9px] leading-[1.2] text-[#00ff41]/70 sm:text-[11px]">
        {[0, 1]
          .map((i) => (i < steamRowsShown ? steam[i] : " "))
          .join("\n")}
        {"\n"}
        {BODY.map((line, i) => {
          const order = BODY.length - 1 - i; // bottom row = 0
          return order < bodyRowsShown ? line : " ";
        }).join("\n")}
      </pre>

      <div className="mt-3 text-[9px] tracking-[0.2em] text-[#00ff41]/30">
        {done ? "AROMA ↑ · SLURP · SPIT" : "POURING…"}
      </div>

      {done && onDone && (
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDoneRef.current?.();
          }}
          className="mt-3 animate-pulse rounded border border-[#00ff41]/40 bg-[#00ff41]/5 px-4 py-2 text-[10px] tracking-[0.2em] text-[#00ff41]/85"
        >
          [ TAP TO CONTINUE ]
        </button>
      )}
    </div>
  );
}

/** Live ASCII meters — mirrors the scores as they are tapped. */
export function TasteMeter({ scores }: { scores: TasteScores }) {
  return (
    <div className="mt-3 select-none rounded border border-[#00ff41]/15 p-2.5">
      <div className="text-[9px] tracking-[0.22em] text-[#00ff41]/35">LIVE SENSORY MAP</div>
      <div className="mt-1.5 space-y-0.5 font-mono text-[10px] leading-4">
        {SCORE_FIELDS.map((f) => {
          const v = scores[f.key] ?? 0;
          return (
            <div key={f.key} className="flex items-center gap-1.5">
              <span className="w-[52px] shrink-0 text-[#00ff41]/40">{f.label.slice(0, 7)}</span>
              <span className="text-[#00ff41]/80">{"█".repeat(v)}</span>
              <span className="text-[#00ff41]/20">{"░".repeat(5 - v)}</span>
              <span className="text-[#00ff41]/45">{v}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
