"use client";

import { useEffect, useRef, useState } from "react";

/**
 * V60 pour intro — same 170ms row-by-row rhythm as the tree intro,
 * revealed from the cup upward like coffee filling the server.
 */

const STEP_MS = 170;

const DRIP = ["             ·", "             ,", "             '"];

const V60 = [
  "         (   )   (   )",
  "     ____________________",
  "    /                    \\",
  "   |   ~~~~~~~~~~~~~~~~   |",
  "    \\                    /",
  "     \\  ~~~~~~~~~~~~~~  /",
  "      \\________________/",
  "           ||    ||",
];

const CUP = [
  "            .-----.",
  "           |  ~~~  |]",
  "           |  ~~~  |]",
  "            '-----'",
];

export function BrewIntro({ onDone }: { onDone: () => void }) {
  const [revealed, setRevealed] = useState(0);
  const [drip, setDrip] = useState(0);

  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  const lines = [...V60, DRIP[drip], ...CUP];
  const total = lines.length;
  const done = revealed >= total;

  // grow bottom → top
  useEffect(() => {
    if (revealed >= total) return;
    const t = setTimeout(() => setRevealed((r) => r + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [revealed, total]);

  // drops keep falling
  useEffect(() => {
    const t = setInterval(() => setDrip((d) => (d + 1) % DRIP.length), 420);
    return () => clearInterval(t);
  }, []);

  // no auto-advance: wait for a tap (Parkee, 2026-12-09)
  // keyboard skip
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onDoneRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div
      className="card-in cursor-pointer select-none py-6 text-center"
      onClick={() => onDoneRef.current()}
      title="แตะเพื่อข้าม"
    >
      <div className="text-[9px] tracking-[0.3em] text-[#00ff41]/40">BREWING · V60</div>

      <pre className="mt-4 overflow-visible text-[9px] leading-[1.2] text-[#00ff41]/75 sm:text-[11px]">
        {lines
          .map((line, i) => {
            const order = total - 1 - i; // bottom row = 0
            return order < revealed ? line : " ";
          })
          .join("\n")}
      </pre>

      <div className="mt-3 text-[9px] tracking-[0.25em] text-[#00ff41]/35">
        {done ? "DECODING SENSORY → RECIPE" : "POURING…"}
      </div>

      <div className="mt-3 h-9">
        {done ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDoneRef.current();
            }}
            className="animate-pulse rounded border border-[#00ff41]/40 bg-[#00ff41]/5 px-5 py-2 text-[10px] tracking-[0.2em] text-[#00ff41]/85"
          >
            [ TAP TO CONTINUE ]
          </button>
        ) : null}
      </div>
    </div>
  );
}
