"use client";

import { useEffect, useRef, useState } from "react";
import { addBrewLog, clockMs, loadBrewLog, type BrewRating } from "../../lib/brewlog";
import { BAD_TASTES } from "../../lib/sensory";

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

function cupAscii(fillPct: number): string {
  const rows = 4;
  const clamped = Math.max(0, Math.min(100, fillPct));
  const filled = Math.round((clamped / 100) * rows);
  const lines = ["  ( (", " .----."];
  for (let i = 0; i < rows; i++) {
    const fromBottom = rows - 1 - i;
    lines.push(fromBottom < filled ? " |~~~~|" : " |    |");
  }
  lines.push(" '----'");
  return lines.join("\n");
}

const TUBE_TONE = {
  cyan: "bg-[#7fd1ff] shadow-[0_0_6px_#7fd1ff]",
  gold: "bg-[#ffd23f] shadow-[0_0_6px_#ffd23f]",
  green: "bg-[#00ff41] shadow-[0_0_6px_#00ff41]",
  red: "bg-[#ff6b6b] shadow-[0_0_6px_#ff6b6b]",
};

/**
 * Countdown tube: drains while the clock runs, then glides back to full when a
 * new cycle starts. The sweep + glow fire only on that refill moment, so the
 * animation reads as "หลอดเต็มใหม่" and not as constant blinking.
 */
function CountBar({
  value,
  total,
  tone = "green",
}: {
  value: number | null;
  total: number | null;
  tone?: keyof typeof TUBE_TONE;
}) {
  const pct =
    value != null && total != null && total > 0
      ? Math.max(0, Math.min(1, value / total))
      : 0;
  const prev = useRef(pct);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    const wasLow = prev.current <= 0.02;
    prev.current = pct;
    if (pct >= 0.98 && wasLow) {
      setFlash(true);
      const id = window.setTimeout(() => setFlash(false), 700);
      return () => window.clearTimeout(id);
    }
  }, [pct]);

  return (
    <div
      className={`relative mt-0.5 h-1.5 w-full overflow-hidden rounded-full bg-[#00ff41]/10 ${
        flash ? "tube-flash" : ""
      }`}
    >
      <div
        className={`tube-fill h-full rounded-full ${TUBE_TONE[tone]}`}
        style={{ width: `${pct * 100}%` }}
      />
      {flash && (
        <span className="tube-sweep pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-white/45" />
      )}
    </div>
  );
}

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
  paceNote = null,
  nextPourLabel = null,
  nextPourAt = null,
  nextPourInSec = null,
  nextPourG = null,
  nextPourWater = null,
  nextPourPct = null,
  nextPourSecMin = null,
  nextPourSecMax = null,
  nextPourDeliverySec = null,
  overSec = 0,
  badTaste = [],
  onBadTaste,
  curLabel = null,
  curMl = null,
  curWater = null,
  curFrom = null,
  curTo = null,
  curRemainSec = null,
  curDurSec = null,
  deliveryTotalSec = null,
  nextInTotalSec = null,
  curPours = false,
  finished = false,
  totalWater = null,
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
  /**
   * pace map — คำบอกวิธีเท อ่านก่อนตัวเลข:
   * [ความสูงหัวกา HIGH/PAR/LOW] [แรงวน EASY/MEDIUM/HARD] [CENTER เฉพาะสูตรจงใจลด turbulence] [เร็ววน SLOW/STEADY/FAST] POUR
   */
  paceNote?: string | null;
  nextPourLabel?: string | null;
  /** scheduled clock time of that step, e.g. "01:20" (counted from 00:00) */
  nextPourAt?: string | null;
  nextPourInSec?: number | null;
  /** grams to add on the upcoming pour */
  nextPourG?: number | null;
  /** cumulative water to reach after the upcoming pour (WATER column) */
  nextPourWater?: number | null;
  /** cumulative % after the upcoming pour (IN column) */
  nextPourPct?: number | null;
  /** fastest / slowest seconds that pour takes inside the 4–6 g/s band */
  nextPourSecMin?: number | null;
  nextPourSecMax?: number | null;
  /** how long water keeps falling through after that pour */
  nextPourDeliverySec?: number | null;
  overSec?: number;
  /** selected bad-taste / sensory defects (lib/sensory ids) */
  badTaste?: string[];
  onBadTaste?: (ids: string[]) => void;
  /** the step that owns the current clock: name + how much water it pours */
  curLabel?: string | null;
  curMl?: number | null;
  curWater?: number | null;
  curFrom?: string | null;
  curTo?: string | null;
  curRemainSec?: number | null;
  /** full length of the current step, for the countdown tube */
  curDurSec?: number | null;
  /** full delivery window of the current pour */
  deliveryTotalSec?: number | null;
  /** full length of the countdown shown as REMAINING */
  nextInTotalSec?: number | null;
  /** current step actually adds water (so a finished DELIVERY can say COMPLETE) */
  curPours?: boolean;
  /** whole brew time is up (or the brew was stopped) */
  finished?: boolean;
  /** total recipe water (ml), used for cup fill % */
  totalWater?: number | null;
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

  // Time is up → freeze the clock. Nothing left to count, so the pour bars go away.
  useEffect(() => {
    if (finished && running) setRunning(false);
  }, [finished, running]);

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
    onBadTaste?.([]);
  };

  const toggleBad = (id: string) => {
    onBadTaste?.(
      badTaste.includes(id) ? badTaste.filter((x) => x !== id) : [...badTaste, id]
    );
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
  const fillPct =
    totalWater != null && totalWater > 0
      ? Math.max(0, Math.min(100, Math.round(((curWater ?? 0) / totalWater) * 100)))
      : null;
  const cup = fillPct != null ? cupAscii(fillPct) : null;

  return (
    <div className="mt-4 rounded border border-[#00ff41]/25 bg-black/40 p-3">
      <div className="flex items-center justify-between text-[9px] tracking-[0.2em] text-[#00ff41]/45">
        <span>BREW TIMER</span>
        <span className={running ? "text-[#00ff41]/80" : "text-[#00ff41]/30"}>
          {running
            ? "● RUNNING"
            : finished
              ? "■ FINISHED"
              : ms > 0
                ? "▮▮ PAUSED"
                : "○ READY"}
        </span>
      </div>

      {finished && (
        <div className="mt-2 flex items-center justify-between gap-2 rounded border border-[#ff6b6b]/60 bg-[#ff6b6b]/10 px-2 py-1">
          <span className="text-[11px] tracking-[0.22em] text-[#ff6b6b]">■ FINISHED</span>
          <span className="font-mono text-[12px] tabular-nums text-[#ff6b6b]/85">
            {clockMs(stoppedAt ?? ms)}
          </span>
        </div>
      )}

      {!finished && (
        <div className="mt-2 rounded border border-[#ffd23f]/40 bg-[#ffd23f]/5 px-2 py-1.5">
          <div className="text-[8px] tracking-[0.18em] text-[#ffd23f]/55">
            STEP ปัจจุบัน · เวลานับจาก 00:00
          </div>
          <div className="mt-0.5 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="font-mono text-[14px] leading-none tabular-nums text-[#ffd23f]">
                {curFrom ?? "00:00"}
                <span className="text-[10px] text-[#ffd23f]/50">–{curTo ?? "--:--"}</span>
              </div>
              <div className="mt-0.5 truncate text-[12px] leading-4 text-[#ffd23f]/85">
                {curLabel ?? "—"}
              </div>
            </div>
            <div className="flex shrink-0 items-end gap-3">
              {cup && (
                <div className="shrink-0 text-right">
                  <pre className="m-0 font-mono text-[8px] leading-[1.1] text-[#7fd1ff]/75">{cup}</pre>
                  <div className="mt-0.5 text-[8px] tracking-[0.08em] text-[#7fd1ff]/55">
                    เติมแล้ว {fillPct}%
                  </div>
                </div>
              )}
              <div className="shrink-0 text-right">
                <div className="font-mono text-[24px] leading-none tabular-nums text-[#7fd1ff]">
                  {curMl != null && curMl > 0 ? `+${curMl} ml` : "—"}
                </div>
                <div className="mt-0.5 text-[9px] leading-3 text-[#7fd1ff]/50">
                  {curMl != null && curMl > 0 ? "เทในสเตปนี้" : "ไม่ต้องเท"}
                </div>
                <div className="font-mono text-[16px] leading-none tabular-nums text-[#00ff41]">
                  น้ำรวม {curWater ?? 0} / {totalWater ?? "—"} ml
                </div>
              </div>
            </div>
          </div>
          <CountBar value={curRemainSec} total={curDurSec} tone="green" />
          <div className="mt-1 flex items-baseline justify-end gap-2 border-t border-[#ffd23f]/15 pt-0.5 text-[9px] text-[#00ff41]/55">
            <span className="font-mono">
              {curRemainSec != null ? `เหลือ ${Math.max(0, Math.ceil(curRemainSec))}s` : ""}
            </span>
          </div>
        </div>
      )}

      <div className="mt-2 grid grid-cols-1 items-start gap-3 md:grid-cols-3">
        {/* Column 1: เวลา (เดิมซ้าย) */}
        <div className="flex flex-col justify-between rounded border border-[#00ff41]/15 bg-black/30 p-2">
          <div className="text-[8px] tracking-[0.18em] text-[#00ff41]/40">ELAPSED · เวลา</div>
          <div className="glow mt-1 font-mono text-[30px] leading-none tabular-nums tracking-tight text-[#00ff41]">
            {clockMs(ms)}
          </div>
          <div className="mt-2 flex flex-col gap-1.5">
            {!running ? (
              <button
                onClick={() => setRunning(true)}
                disabled={finished}
                className={`rounded border px-3 py-1.5 text-[11px] tracking-wider ${
                  finished
                    ? "border-[#00ff41]/15 text-[#00ff41]/25"
                    : "border-[#00ff41]/60 bg-[#00ff41]/15 text-[#00ff41]"
                }`}
              >
                {finished ? "■ จบแล้ว" : ms > 0 ? "▶ RESUME" : "▶ START"}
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

        {/* Column 2: DELIVERY นับถอยหลัง / g/s */}
        <div className="rounded border border-[#00ff41]/15 bg-black/30 p-2 text-[9px] leading-4">
          <div className="text-[8px] tracking-[0.18em] text-[#7fd1ff]/50">DELIVERY TIME · นับถอยหลัง</div>
          {paceNote && (
            <div
              className="mt-1.5 break-words rounded border border-[#ffd23f]/40 bg-[#ffd23f]/10 px-1.5 py-1 text-center text-[15px] font-bold leading-5 tracking-[0.08em] text-[#ffd23f]"
              title={paceNote}
            >
              {paceNote}
            </div>
          )}
          {!finished && nextPourInSec != null && (
            <div className="mt-1 rounded border border-[#00ff41]/30 bg-[#00ff41]/5 px-1.5 py-0.5 text-center text-[11px] tracking-[0.06em] text-[#00ff41]/85">
              NEXT POUR READY IN{" "}
              <span className="font-mono text-[14px] font-bold tabular-nums text-[#00ff41]">
                {Math.ceil(nextPourInSec)}s
              </span>
              {nextPourLabel ? ` · ${nextPourLabel}` : ""}
            </div>
          )}
          {finished ? (
            <div className="mt-1 space-y-1 text-[#00ff41]/70">
              <div className="font-mono text-[18px] leading-none tabular-nums text-[#ff6b6b]/80">■ COMPLETE</div>
              <div className="font-mono text-[13px] leading-4 text-[#ffd23f]">
                เวลาชง {clockMs(stoppedAt ?? ms)}
              </div>
            </div>
          ) : deliveryInSec != null ? (
            <div className="mt-1">
              <div className="font-mono text-[28px] leading-none tabular-nums text-[#7fd1ff]">
                {Math.ceil(deliveryInSec)}s
              </div>
              <CountBar value={deliveryInSec} total={deliveryTotalSec} tone="cyan" />
              <div className="mt-1 text-[9px] text-[#7fd1ff]/55">กำลังเทน้ำเข้า (water-in)</div>
            </div>
          ) : readyInSec != null ? (
            // เทน้ำเข้าเสร็จแล้ว แต่ step ยังไม่จบ 100% → รอ (WAIT IN)
            <div className="mt-1">
              <div className="text-[8px] tracking-[0.18em] text-[#ffd23f]/60">WAIT IN · รอจบสเตป</div>
              <div className="font-mono text-[36px] leading-none tabular-nums text-[#ffd23f]">
                {Math.ceil(readyInSec)}s
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#ffd23f]/15">
                <div
                  className="h-full rounded-full bg-[#ffd23f] shadow-[0_0_6px_#ffd23f] transition-all"
                  style={{
                    width: `${Math.max(0, Math.min(100, (1 - readyInSec / Math.max(1, nextInTotalSec ?? curDurSec ?? 1)) * 100))}%`,
                  }}
                />
              </div>
              <div className="mt-1 text-[9px] text-[#ffd23f]/60">เทน้ำครบแล้ว · รอจบสเตป</div>
            </div>
          ) : (
            <div className="mt-1">
              <div className="font-mono text-[18px] leading-none tracking-[0.08em] text-[#ff6b6b]/80">
                {nextLabel ? "■ COMPLETE" : "--"}
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#ff6b6b]/15">
                <div
                  className={`h-full w-full rounded-full ${
                    curPours ? "bg-[#ff6b6b] shadow-[0_0_6px_#ff6b6b]" : "bg-[#ff6b6b]/35"
                  }`}
                />
              </div>
              <div className="mt-1 text-[9px] text-[#00ff41]/45">
                {nextLabel ? "เทน้ำครบแล้ว" : "รอเริ่มชง"}
              </div>
            </div>
          )}
          <div className="mt-2 flex items-baseline justify-between gap-2 border-t border-[#7fd1ff]/15 pt-1">
            <span className="tracking-[0.12em] text-[#7fd1ff]/45">FLOWRATE</span>
            <span className="font-mono text-[16px] leading-none tabular-nums text-[#7fd1ff]/85">
              {flowText != null ? `${flowText} g/s` : "—"}
            </span>
          </div>
          {!finished && nextLabel && (
            <div className="mt-1 text-[10px] text-[#00ff41]/55">
              → ถัดไป: {nextLabel === "DONE" ? <span className="text-[#ff6b6b]">DONE</span> : nextLabel}
            </div>
          )}
          {overSec > 0 && (
            <div className="mt-1 text-[9px] tracking-[0.08em] text-[#ff6b6b]/85">
              ⚠ เกินเวลา +{Math.ceil(overSec)}s
            </div>
          )}
        </div>

        {/* Column 3: เทแบบรวม goal แต่ละสเต็ป + % */}
        <div className="rounded border border-[#00ff41]/15 bg-black/30 p-2 text-[9px] leading-4">
          <div className="text-[8px] tracking-[0.18em] text-[#ffd23f]/55">POUR GOAL · รวมแต่ละสเต็ป</div>
          <div className="mt-1 truncate text-[11px] leading-4 text-[#ffd23f]/85">
            {curLabel ?? "—"}
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="tracking-[0.12em] text-[#7fd1ff]/45">เทสเต็ปนี้</span>
            <span className="font-mono text-[22px] leading-none tabular-nums text-[#7fd1ff]">
              {curMl != null && curMl > 0 ? `+${curMl} ml` : "—"}
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="tracking-[0.12em] text-[#00ff41]/45">น้ำรวม (GOAL)</span>
            <span className="font-mono text-[26px] leading-none tabular-nums text-[#00ff41]">
              {curWater ?? 0}
              <span className="text-[13px] text-[#00ff41]/50"> / {totalWater ?? "—"} ml</span>
            </span>
          </div>
          <div className="mt-1 flex items-baseline justify-between gap-2">
            <span className="tracking-[0.12em] text-[#ffd23f]/50">% การเท</span>
            <span className="font-mono text-[20px] leading-none tabular-nums text-[#ffd23f]">
              {fillPct != null ? `${fillPct}%` : "—"}
            </span>
          </div>
          <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#00ff41]/10">
            <div
              className="h-full rounded-full bg-[#ffd23f] shadow-[0_0_6px_#ffd23f] transition-all"
              style={{ width: `${fillPct ?? 0}%` }}
            />
          </div>
          {nextPourLabel && !finished && (
            <div className="mt-2 border-t border-[#00ff41]/10 pt-1 text-[10px] text-[#00ff41]/55">
              ถัดไป: {nextPourLabel}
              {nextPourG != null ? ` +${nextPourG}ml` : ""}
              {nextPourPct != null ? ` → ${nextPourPct}%` : ""}
            </div>
          )}
        </div>
      </div>

      <div className="mt-3 border-t border-[#00ff41]/15 pt-2">
        <div className="text-[9px] tracking-[0.2em] text-[#00ff41]/45">
          HOW WAS THE CUP? · ประเมินความพึงพอใจ
        </div>
        {!finished ? (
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
        {finished && (
          <div className="mt-2 border-t border-[#ff9f43]/20 pt-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] tracking-[0.18em] text-[#ffb066]">
                BAD TASTE · ตอนชิม / หลังชง
              </span>
              {badTaste.length > 0 && (
                <span className="text-[9px] font-bold text-[#ff9f43]">{badTaste.length} selected</span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap gap-1">
              {BAD_TASTES.map((b) => {
                const on = badTaste.includes(b.id);
                return (
                  <button
                    key={b.id}
                    onClick={() => toggleBad(b.id)}
                    title={`${b.cue} · ${b.cause}`}
                    className={`rounded border px-1.5 py-0.5 text-left transition-colors ${
                      on
                        ? "border-[#ff9f43] bg-[#ff9f43]/25 text-[#fff0e0]"
                        : "border-[#ff9f43]/35 text-[#ffd9b8] hover:border-[#ff9f43]/80 hover:text-[#ffb066]"
                    }`}
                  >
                    <span className="block text-[10px] leading-3">{b.th}</span>
                    <span className={`block text-[8px] leading-3 ${on ? "text-[#ffc888]" : "text-[#ff9f43]/60"}`}>
                      {b.en}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1 text-[9px] leading-4 text-[#ffb066]/70">
              เลือกได้หลายอย่าง · กด CONFIRM ในกล่อง AUTO DIAL-IN ด้านล่างเพื่อใช้สูตรใหม่
            </p>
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
