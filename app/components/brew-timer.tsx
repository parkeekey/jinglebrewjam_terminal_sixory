"use client";

import { useEffect, useState } from "react";
import { addBrewLog, clockMs, loadBrewLog, type BrewRating } from "../../lib/brewlog";

const FACES: Record<
  BrewRating,
  { art: string; label: string; th: string; color: string; border: string }
> = {
  down: {
    art: "  .-----.\n | x   x |\n |   ^   |\n  \\_____/",
    label: "NOT FOR ME",
    th: "ไม่ชอบ",
    color: "text-[#ff6b6b]",
    border: "border-[#ff6b6b]/45",
  },
  flat: {
    art: "  .-----.\n | o   o |\n |   -   |\n  \\_____/",
    label: "SO-SO",
    th: "เฉย ๆ",
    color: "text-[#00ff41]",
    border: "border-[#00ff41]/45",
  },
  up: {
    art: "  .-----.\n | ^   ^ |\n |  \\_/  |\n  \\_____/",
    label: "LIKE IT",
    th: "ชอบ",
    color: "text-[#ffd23f]",
    border: "border-[#ffd23f]/45",
  },
};

export type TimerState = { ms: number; running: boolean; stoppedAt: number | null };

export function BrewTimer({
  brewerId,
  brewerName,
  profileLabel,
  onState,
  nextLabel,
  nextInSec,
  readyInSec = null,
  deliveryInSec = null,
  flowText = null,
  nextPourLabel = null,
  nextPourInSec = null,
  nextPourG = null,
  nextPourSecMin = null,
  nextPourSecMax = null,
  nextPourDeliverySec = null,
  overSec = 0,
}: {
  brewerId?: string;
  brewerName?: string;
  profileLabel?: string;
  onState?: (s: TimerState) => void;
  nextLabel?: string | null;
  nextInSec?: number | null;
  readyInSec?: number | null;
  deliveryInSec?: number | null;
  /** pour rate band, e.g. "4–6" (g/s) */
  flowText?: string | null;
  nextPourLabel?: string | null;
  nextPourInSec?: number | null;
  /** grams to add on the upcoming pour */
  nextPourG?: number | null;
  /** fastest / slowest seconds that pour takes inside the 4–6 g/s band */
  nextPourSecMin?: number | null;
  nextPourSecMax?: number | null;
  /** how long water keeps falling through after that pour */
  nextPourDeliverySec?: number | null;
  overSec?: number;
}) {
  const [ms, setMs] = useState(0);
  const [running, setRunning] = useState(false);
  const [stoppedAt, setStoppedAt] = useState<number | null>(null);
  const [rating, setRating] = useState<BrewRating | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    onState?.({ ms, running, stoppedAt });
  }, [ms, running, stoppedAt, onState]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setMs((v) => v + 100), 100);
    return () => window.clearInterval(id);
  }, [running]);

  // PAUSE freezes the clock and keeps the brew alive (resume continues).
  const pause = () => {
    setRunning(false);
  };

  // STOP ends the brew: the frozen time becomes the finished time and rating opens.
  const stop = () => {
    setRunning(false);
    setStoppedAt(ms);
  };

  const reset = () => {
    setRunning(false);
    setMs(0);
    setStoppedAt(null);
    setRating(null);
    setSaved(false);
  };

  const choose = (r: BrewRating) => {
    setRating(r);
    addBrewLog({
      at: Date.now(),
      seconds: Math.round((stoppedAt ?? ms) / 1000),
      rating: r,
      brewerId,
      brewerName,
      profileLabel,
    });
    setSaved(true);
  };

  const last = typeof window !== "undefined" ? loadBrewLog()[0] : undefined;

  return (
    <div className="mt-4 rounded border border-[#00ff41]/25 bg-black/40 p-3">
      <div className="flex items-center justify-between text-[9px] tracking-[0.2em] text-[#00ff41]/45">
        <span>BREW TIMER</span>
        <span className={running ? "text-[#00ff41]/80" : "text-[#00ff41]/30"}>
          {running
            ? "● RUNNING"
            : stoppedAt !== null
              ? "■ STOPPED"
              : ms > 0
                ? "▮▮ PAUSED"
                : "○ READY"}
        </span>
      </div>

      <div className="mt-2 grid grid-cols-1 items-start gap-3 md:grid-cols-3">
        {/* Column 1: Primary Digital Clock */}
        <div className="flex flex-col justify-between rounded border border-[#00ff41]/15 bg-black/30 p-2">
          <div className="text-[8px] tracking-[0.18em] text-[#00ff41]/40">ELAPSED</div>
          <div className="glow mt-1 font-mono text-[30px] leading-none tabular-nums tracking-tight text-[#00ff41]">
            {clockMs(ms)}
          </div>
        </div>

        {/* Column 2: Brew Telemetry & Next Pour */}
        <div className="rounded border border-[#00ff41]/15 bg-black/30 p-2 text-[9px] leading-4">
          {stoppedAt !== null ? (
            <div className="text-[#ffd23f]/80">
              FINISHED
              <br />
              <span className="text-[12px] text-[#ffd23f]">{clockMs(stoppedAt)}</span>
              {flowText != null && (
                <div className="text-[10px] text-[#7fd1ff]/70">FLOW {flowText} g/s</div>
              )}
              {overSec > 0 && (
                <div className="mt-1 text-[9px] tracking-[0.08em] text-[#ff6b6b]/85">
                  ⚠ เกินเวลา +{Math.ceil(overSec)}s
                </div>
              )}
            </div>
          ) : nextLabel || deliveryInSec != null || readyInSec != null ? (
            <div className="space-y-0.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="tracking-[0.12em] text-[#7fd1ff]/55">DELIVERY</span>
                <span className="font-mono text-[15px] leading-none tabular-nums text-[#7fd1ff]">
                  {deliveryInSec != null ? `${Math.ceil(deliveryInSec)}s` : "0s"}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="tracking-[0.12em] text-[#7fd1ff]/40">FLOWRATE</span>
                <span className="font-mono text-[15px] leading-none tabular-nums text-[#7fd1ff]/80">
                  {flowText != null ? `${flowText} g/s` : "—"}
                </span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="tracking-[0.12em] text-[#00ff41]/45">UPCOMING NEXT POUR</span>
                <span
                  className={`font-mono text-[15px] leading-none tabular-nums ${
                    nextPourInSec != null && nextPourInSec <= 10 ? "text-[#ffd23f]" : "text-[#00ff41]/80"
                  }`}
                >
                  {nextPourInSec != null ? `${Math.ceil(nextPourInSec)}s` : "\u2014"}
                </span>
              </div>
              {nextPourInSec != null ? (
                <div
                  className={`text-[10px] leading-4 ${
                    nextPourInSec <= 10 ? "text-[#ffd23f]" : "text-[#00ff41]/55"
                  }`}
                >
                  <div>
                    {"\u2192"} {nextPourLabel ?? "POUR"} · เท{" "}
                    <span className="font-mono text-[12px]">
                      {nextPourG != null ? `+${nextPourG} g` : "\u2014"}
                    </span>
                  </div>
                  <div>
                    ใช้เวลาเท{" "}
                    <span className="font-mono text-[11px]">
                      {nextPourSecMin != null && nextPourSecMax != null
                        ? nextPourSecMin === nextPourSecMax
                          ? `${nextPourSecMin} วิ`
                          : `${nextPourSecMin}\u2013${nextPourSecMax} วิ`
                        : "\u2014"}
                    </span>
                    <span className="text-[#00ff41]/35">{" @4–6 g/s"}</span>
                  </div>
                  {nextPourDeliverySec != null && (
                    <div className="text-[#7fd1ff]/70">
                      delivery <span className="font-mono">~{Math.round(nextPourDeliverySec)} วิ</span>
                    </div>
                  )}
                  {nextPourInSec <= 10 ? <div>เตรียมเท</div> : null}
                </div>
              ) : null}
              <div className="flex items-baseline justify-between gap-2">
                <span className="tracking-[0.12em] text-[#00ff41]/45">
                  {readyInSec != null ? "READY" : "REMAINING"}
                </span>
                <span
                  className={`font-mono text-[17px] leading-none tabular-nums ${
                    readyInSec != null
                      ? "text-[#ffd23f]"
                      : nextLabel === "DONE"
                        ? "text-[#ff6b6b]"
                        : "text-[#ffd23f]"
                  }`}
                >
                  {readyInSec != null
                    ? Math.max(1, Math.ceil(readyInSec))
                    : typeof nextInSec === "number"
                      ? `${Math.ceil(nextInSec)}s`
                      : "—"}
                </span>
              </div>
              <div className="text-[10px] text-[#00ff41]/55">
                → {nextLabel === "DONE" ? <span className="text-[#ff6b6b]">DONE</span> : (nextLabel ?? "—")}
              </div>
              {overSec > 0 && (
                <div className="text-[9px] tracking-[0.08em] text-[#ff6b6b]/85">
                  ⚠ เกินเวลา +{Math.ceil(overSec)}s
                </div>
              )}
            </div>
          ) : (
            <div className="text-[#00ff41]/25">
              DELIVERY / FLOWRATE / REMAINING
              <br />
              <span className="font-mono text-[15px] leading-none">-- · -- · --</span>
            </div>
          )}
        </div>

        {/* Column 3: Timer Controls */}
        <div className="flex flex-col justify-center gap-1.5 rounded border border-[#00ff41]/15 bg-black/30 p-2">
        {!running ? (
          <button
            onClick={() => setRunning(true)}
            disabled={stoppedAt !== null}
            className={`rounded border px-3 py-1.5 text-[11px] tracking-wider ${
              stoppedAt !== null
                ? "border-[#00ff41]/15 text-[#00ff41]/25"
                : "border-[#00ff41]/60 bg-[#00ff41]/15 text-[#00ff41]"
            }`}
          >
            {ms > 0 ? "▶ RESUME" : "▶ START"}
          </button>
        ) : (
          <button
            onClick={pause}
            className="rounded border border-[#ffd23f]/60 bg-[#ffd23f]/10 px-3 py-1.5 text-[11px] tracking-wider text-[#ffd23f]"
          >
            ▮▮ PAUSE
          </button>
        )}
        <button
          onClick={stop}
          disabled={ms === 0 || stoppedAt !== null}
          className={`rounded border px-3 py-1.5 text-[11px] tracking-wider ${
            ms === 0 || stoppedAt !== null
              ? "border-[#ff6b6b]/20 text-[#ff6b6b]/30"
              : "border-[#ff6b6b]/60 bg-[#ff6b6b]/10 text-[#ff6b6b]"
          }`}
        >
          ■ STOP
        </button>
        <button
          onClick={reset}
          className="rounded border border-[#00ff41]/25 px-3 py-1.5 text-[11px] tracking-wider text-[#00ff41]/60"
        >
          ↺ RESET
        </button>
      </div>
      </div>

      <div className="mt-3 border-t border-[#00ff41]/15 pt-2">
        <div className="text-[9px] tracking-[0.2em] text-[#00ff41]/45">
          HOW WAS THE CUP? · ประเมินความพึงพอใจ
        </div>
        {stoppedAt === null ? (
          <p className="mt-1.5 text-[10px] leading-4 text-[#00ff41]/35">
            ชงให้จบก่อน แล้วกด <span className="text-[#ff6b6b]/70">■ STOP</span> เพื่อล็อกเวลาที่ใช้จริง
            และให้คะแนนถ้วยนี้
          </p>
        ) : (
        <div className="mt-1.5 grid grid-cols-3 gap-1.5">
          {(Object.keys(FACES) as BrewRating[]).map((k) => {
            const f = FACES[k];
            const on = rating === k;
            return (
              <button
                key={k}
                onClick={() => choose(k)}
                className={`rounded border p-1.5 transition-colors ${
                  on ? `${f.border} bg-white/5` : "border-[#00ff41]/15 hover:border-[#00ff41]/35"
                }`}
              >
                <pre
                  className={`m-0 text-[8px] leading-[1.05] ${on ? f.color : "text-[#00ff41]/45"}`}
                >
                  {f.art}
                </pre>
                <div
                  className={`mt-1 text-[8px] tracking-[0.12em] ${on ? f.color : "text-[#00ff41]/35"}`}
                >
                  {f.label}
                </div>
                <div className={`text-[9px] ${on ? f.color : "text-[#00ff41]/30"}`}>{f.th}</div>
              </button>
            );
          })}
        </div>
        )}
        {saved && rating && (
          <p className="mt-1.5 text-[9px] leading-4 text-[#00ff41]/55">
            ✓ บันทึกในเครื่องนี้แล้ว · {FACES[rating].th} · {clockMs(stoppedAt ?? ms)}
          </p>
        )}
        {last && !saved && (
          <p className="mt-1.5 text-[9px] leading-4 text-[#00ff41]/30">
            ครั้งก่อน: {FACES[last.rating].th} · {Math.floor(last.seconds / 60)}:
            {String(last.seconds % 60).padStart(2, "0")}
            {last.brewerName ? ` · ${last.brewerName}` : ""}
          </p>
        )}
      </div>
    </div>
  );
}
