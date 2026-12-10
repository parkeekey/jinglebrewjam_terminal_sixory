"use client";

import { useEffect, useMemo, useState } from "react";
import {
  agitationOf,
  bar,
  bioOf,
  BREWERS,
  MATERIAL_NOTE,
  MATERIAL_ORDER,
  materialOf,
  methodSteps,
  slotLabel,
  suggestBrewers,
  type Answers,
  type Brewer,
  type MaterialId,
  type Slot,
  type Suggestion,
} from "../../lib/brewers";
import { Btn } from "./views";

const CLASS_STYLE: Record<Brewer["cls"], string> = {
  CONICAL: "text-[#ffcc66]/85 border-[#ffcc66]/40",
  FLAT: "text-[#7fd1ff]/85 border-[#7fd1ff]/40",
  WEDGE: "text-[#c9a6ff]/85 border-[#c9a6ff]/40",
  TUBE: "text-[#ff9f43]/85 border-[#ff9f43]/40",
  RADIAL: "text-[#00ff41]/80 border-[#00ff41]/40",
};

const SLOT_HINT: Record<Slot, string> = {
  MAX_CONTROL: "คุมมือได้มากที่สุด — ฝึกได้เยอะ แต่ให้อภัยน้อย",
  BALANCED: "ตรงกับมือที่คุณบอก — ระยะห่างคุมมือ ±1 นับว่าใกล้พอ",
  MOST_FORGIVING: "เทพลาดก็ยังรอด — เอาไว้เทียบว่าต่างกันแค่ไหน",
  ALTERNATE_METHOD: "วิธีสกัดคนละแบบ ที่เข้ากับรสที่คุณเพิ่งชิม",
};

function StatBar({ label, value, shown }: { label: string; value: number; shown: number }) {
  return (
    <div className="flex items-center gap-2 text-[10px]">
      <span className="w-[76px] shrink-0 tracking-wider text-[#00ff41]/45">{label}</span>
      <span className="font-mono text-[11px] tracking-tighter text-[#00ff41]">
        {bar(Math.min(value, shown))}
      </span>
      <span className="w-6 text-right text-[#00ff41]/70">
        {shown >= value ? value : ""}
      </span>
    </div>
  );
}

// fast terminal type-out — decoration only, ~1s for a whole paragraph
function TerminalText({ text }: { text: string }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const id = window.setInterval(() => {
      setN((v) => {
        if (v >= text.length) {
          window.clearInterval(id);
          return v;
        }
        return Math.min(text.length, v + 7);
      });
    }, 16);
    return () => window.clearInterval(id);
  }, [text]);
  const done = n >= text.length;
  return (
    <span>
      {text.slice(0, n)}
      {!done && <span className="animate-pulse text-[#00ff41]/70">▊</span>}
    </span>
  );
}

function MiniBar({ label, value }: { label: string; value: number }) {  return (
    <div className="flex items-center gap-1.5 text-[9px] text-[#00ff41]/45">
      <span className="w-8 shrink-0">{label}</span>
      <span className="font-mono text-[10px] tracking-tighter text-[#00ff41]/80">
        {"█".repeat(value)}
        <span className="text-[#00ff41]/15">{"░".repeat(10 - value)}</span>
      </span>
    </div>
  );
}

export function EquipmentPick({
  onDone,
  onBack,
  backLabel = "← กลับ",
  title = "SUGGESTED EQUIPMENT",
}: {
  onDone: (b: Brewer) => void;
  onBack?: () => void;
  backLabel?: string;
  title?: string;
}) {
  const [step, setStep] = useState<"q" | "out" | "card">("q");
  const [control, setControl] = useState<1 | 2 | 3 | 4 | 5>(3);
  // Everyone at the event has a gooseneck kettle (Parkee, 2026-12-09) — not asked,
  // not used to filter. It is only shown on the chosen device's card.
  const gooseneck = true;
  const [cups, setCups] = useState<1 | 2 | 4 | 6>(2);
  const [taste, setTaste] = useState<"sweet" | "sour" | "balanced">("balanced");
  const [chosen, setChosen] = useState<Brewer | null>(null);
  const [mat, setMat] = useState<MaterialId | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [tick, setTick] = useState(0);

  const answers: Answers = { control, gooseneck, cups, taste };
  const result = useMemo(() => suggestBrewers(answers), [control, cups, taste]);

  // stat bars fill one by one, 10 steps per bar · ~45ms per step
  useEffect(() => {
    if (step !== "card") return;
    setTick(0);
    const id = window.setInterval(() => {
      setTick((v) => (v >= 40 ? 40 : v + 1));
    }, 45);
    return () => window.clearInterval(id);
  }, [step, chosen?.id]);

  if (step === "q") {
    return (
      <div className="card-in">
        <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">{title}</div>
        <h2 className="glow mt-1 text-xl">อุปกรณ์แบบไหนเข้ากับคุณ?</h2>
        <p className="mt-2 text-[12px] leading-5 text-[#00ff41]/55">
          ตอบ 3 ข้อ · ระบบจะคัดมา <span className="text-[#00ff41]">4 ตัว</span>{" "}
          ให้เลือกเอง (ไม่บังคับ)
        </p>

        <div className="mt-5">
          <div className="mb-1.5 text-[10px] tracking-[0.2em] text-[#00ff41]/50">
            01 · อยากคุมมือเองแค่ไหน?
          </div>
          <div className="flex gap-1.5">
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <button
                key={n}
                onClick={() => setControl(n)}
                className={`flex-1 rounded border py-2 text-[12px] transition-colors ${
                  control === n
                    ? "border-[#00ff41] bg-[#00ff41]/20 text-[#00ff41]"
                    : "border-[#00ff41]/20 text-[#00ff41]/45"
                }`}
              >
                {n}
              </button>
            ))}
          </div>
          <p className="mt-1 text-[10px] text-[#00ff41]/35">
            1 = อยากให้อุปกรณ์ทำให้ · 5 = อยากคุมทุกตัวแปรเอง
          </p>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 text-[10px] tracking-[0.2em] text-[#00ff41]/50">
            02 · ชงกี่ถ้วยต่อครั้ง?
          </div>
          <div className="flex gap-2">
            {([
              [1, "1"],
              [2, "2"],
              [4, "3–4"],
              [6, "5+"],
            ] as const).map(([v, label]) => (
              <Btn key={v} variant={cups === v ? "primary" : "ghost"} onClick={() => setCups(v)}>
                {label}
              </Btn>
            ))}
          </div>
        </div>

        <div className="mt-4">
          <div className="mb-1.5 text-[10px] tracking-[0.2em] text-[#00ff41]/50">
            03 · ถ้วยที่เพิ่งชิมเป็นโทนไหน?
          </div>
          <div className="flex gap-1.5">
            {([
              ["sweet", "หวาน"],
              ["balanced", "สมดุล"],
              ["sour", "เปรี้ยว/หอม"],
            ] as const).map(([v, label]) => (
              <button
                key={v}
                onClick={() => setTaste(v)}
                className={`flex-1 rounded border py-1.5 text-[11px] transition-colors ${
                  taste === v
                    ? "border-[#00ff41] bg-[#00ff41]/20 text-[#00ff41]"
                    : "border-[#00ff41]/20 text-[#00ff41]/45"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-[10px] leading-4 text-[#00ff41]/35">
            ใช้เลือก “วิธีสกัด” ที่เข้ากับรส — เป็นการจับคู่เชิงหลักการ (TEAM DEFAULT) ไม่ใช่ผลชิมที่วัดแล้ว
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <Btn variant="primary" onClick={() => setStep("out")}>
            ดูอุปกรณ์ที่แนะนำ →
          </Btn>
          {onBack && <Btn onClick={onBack}>{backLabel}</Btn>}
        </div>
      </div>
    );
  }

  if (step === "out") {
    return (
      <div className="card-in">
        <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">{title}</div>
        <h2 className="glow mt-1 text-lg">เลือก 1 ตัว</h2>
        <p className="mt-1 text-[11px] text-[#00ff41]/50">
          จากคำตอบ: คุม {control}/5 ·{" "}
          {cups === 6 ? "5+" : cups === 4 ? "3–4" : cups} ถ้วย · รส{" "}
          {taste === "sweet" ? "หวาน" : taste === "sour" ? "เปรี้ยว/หอม" : "สมดุล"}
        </p>
        <p className="mt-1 text-[10px] text-[#00ff41]/35">
          HARIO: งานนี้ใช้เบอร์ 02 เท่านั้น (V60 / Mugen / Switch / Neo)
        </p>
        {result.relaxed && (
          <p className="mt-2 rounded border border-[#ffd23f]/40 bg-[#ffd23f]/5 px-2 py-1.5 text-[10px] text-[#ffd23f]/80">
            ⚠ มีตัวที่ความจุไม่พอสำหรับถ้วยที่เลือก — แอปจะลดโดสให้พอดีแทนการซ่อนตัวเลือก
          </p>
        )}

        <div className="mt-4 flex flex-col gap-2">
          {result.picks.map((s: Suggestion, i) => (
            <button
              key={s.brewer.id}
              onClick={() => {
                setChosen(s.brewer);
                setMat(null);
                setStep("card");
              }}
              className="rounded border border-[#00ff41]/25 bg-[#00ff41]/5 p-3 text-left transition-colors hover:border-[#00ff41]/60 hover:bg-[#00ff41]/10"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[9px] tracking-[0.2em] text-[#00ff41]/40">
                  [{String.fromCharCode(65 + i)}] {slotLabel(s.slot)}
                </span>
                <span
                  className={`rounded border px-1.5 py-0.5 text-[8px] tracking-[0.15em] ${CLASS_STYLE[s.brewer.cls]}`}
                >
                  {s.brewer.cls}
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
                <span className="text-[14px] text-[#00ff41]">{s.brewer.name}</span>
                {materialOf(s.brewer.id) && (
                  <span className="rounded border border-[#7fd1ff]/40 px-1.5 py-0.5 text-[8px] tracking-[0.12em] text-[#7fd1ff]">
                    {materialOf(s.brewer.id)!.rec}
                  </span>
                )}
              </div>
              <div className="mt-1.5 space-y-0.5">
                <MiniBar label="HAND" value={s.brewer.stats.handling} />
                <MiniBar label="FLOW" value={s.brewer.stats.flow} />
              </div>
              <div className="mt-1.5 text-[10px] leading-4 text-[#00ff41]/55">{s.why}</div>
              <div className="mt-1 text-[10px] leading-4 text-[#7fd1ff]/80">
                ▸ รสที่ชิม: {s.tasteWhy}
              </div>
              {s.capNote && (
                <div className="mt-0.5 text-[10px] leading-4 text-[#ffd23f]/70">
                  ⚠ {s.capNote}
                </div>
              )}
              {materialOf(s.brewer.id) && (
                <div className="mt-1 text-[10px] leading-4 text-[#7fd1ff]/75">
                  ▸ MATERIAL ที่แนะนำ:{" "}
                  <span className="text-[#7fd1ff]">{materialOf(s.brewer.id)!.suggested}</span>
                  <span className="text-[#7fd1ff]/45">
                    {" "}
                    · หรือ {materialOf(s.brewer.id)!.has.filter((m) => m !== materialOf(s.brewer.id)!.rec).join(" / ") || "ไม่มีวัสดุอื่น"}
                  </span>
                </div>
              )}
              <div className="mt-1 text-[10px] italic leading-4 text-[#00ff41]/35">
                {SLOT_HINT[s.slot]}
              </div>
            </button>
          ))}
        </div>

        <button
          onClick={() => setShowAll((v) => !v)}
          className="mt-3 w-full rounded border border-[#00ff41]/20 px-2 py-1.5 text-[10px] tracking-[0.15em] text-[#00ff41]/50 transition-colors hover:border-[#00ff41]/50"
        >
          {showAll
            ? "▲ ซ่อนรายการทั้งหมด"
            : `▼ ดูอุปกรณ์ทั้งหมด (${BREWERS.length} ตัว)`}
        </button>
        {showAll && (
          <>
            <div className="mt-2 flex flex-col gap-1">
              {BREWERS.filter(
                (b) => !result.picks.some((p) => p.brewer.id === b.id)
              ).map((b) => (
                <button
                  key={b.id}
                  onClick={() => {
                    setChosen(b);
                    setMat(null);
                    setStep("card");
                  }}
                  className="flex items-center justify-between gap-2 rounded border border-[#00ff41]/15 px-2 py-1.5 text-left text-[11px] text-[#00ff41]/70 transition-colors hover:border-[#00ff41]/40"
                >
                  <span>{b.name}</span>
                  <span className="text-[9px] tracking-[0.12em] text-[#00ff41]/35">
                    {b.method} · จุ {b.maxWater} ml
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-1.5 text-[9px] leading-4 text-[#00ff41]/30">
              4 ตัวข้างบนคือ &quot;อันดับที่ตรงที่สุด&quot; ไม่ได้แปลว่าตัวอื่นใช้ไม่ได้ — เลือกเองได้ทุกตัว
            </p>
          </>
        )}

        <div className="mt-4 flex flex-wrap gap-2">
          <Btn onClick={() => setStep("q")}>← แก้คำตอบ</Btn>
          {onBack && <Btn onClick={onBack}>{backLabel}</Btn>}
        </div>
        <p className="mt-3 text-[9px] leading-4 text-[#00ff41]/25">
          สถิติเป็น TEAM RUBRIC ที่สร้างจากข้อเท็จจริงเชิงออกแบบ — ไม่ใช่สเปกผู้ผลิต
        </p>
      </div>
    );
  }

  const b = chosen;
  if (!b) return null;
  const steps = methodSteps(b);
  const shown = (i: number) => Math.max(0, Math.min(10, Math.max(0, tick - i * 10)));
  const barDone = tick >= 40 || shown(3) >= b.stats.forgiveness;

  return (
    <div className="card-in">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">BREWER PROFILE</div>
        <span
          className={`rounded border px-1.5 py-0.5 text-[8px] tracking-[0.15em] ${CLASS_STYLE[b.cls]}`}
        >
          {b.cls}
        </span>
      </div>

      <h2 className="glow mt-1 text-lg">{b.name}</h2>
      <div className="text-[10px] uppercase tracking-[0.15em] text-[#00ff41]/45">
        {b.method} · {b.cups} CUPS · กระดาษ {b.paper}
      </div>

      <p className="mt-2 text-[11px] leading-5 text-[#00ff41]/75">
        <TerminalText text={bioOf(b.id)} />
      </p>

      {materialOf(b.id) && (
        <div className="mt-2 rounded border border-[#7fd1ff]/30 bg-[#7fd1ff]/5 p-2 text-[10px]">
          <div className="tracking-[0.15em] text-[#7fd1ff]/55">MATERIAL ที่แนะนำ</div>
          <div className="mt-0.5 text-[12px] text-[#7fd1ff]">
            ▸ {materialOf(b.id)!.suggested}
          </div>
          <div className="mt-1 leading-4 text-[#7fd1ff]/75">{materialOf(b.id)!.why}</div>

          <div className="mt-2 text-[9px] tracking-[0.12em] text-[#7fd1ff]/40">
            รุ่นนี้มีวัสดุ — แตะเพื่อดูว่าต่างกันตรงไหน
          </div>
          <div className="mt-1 flex flex-wrap gap-1">
            {materialOf(b.id)!
              .has.slice()
              .sort((x, y) => MATERIAL_ORDER.indexOf(x) - MATERIAL_ORDER.indexOf(y))
              .map((m) => {
                const on = (mat ?? materialOf(b.id)!.rec) === m;
                const rec = m === materialOf(b.id)!.rec;
                return (
                  <button
                    key={m}
                    onClick={() => setMat(m)}
                    className={`rounded border px-2 py-0.5 text-[9px] tracking-[0.12em] transition-colors ${
                      on
                        ? "border-[#7fd1ff]/70 bg-[#7fd1ff]/15 text-[#7fd1ff]"
                        : "border-[#7fd1ff]/20 text-[#7fd1ff]/45 hover:border-[#7fd1ff]/50"
                    }`}
                  >
                    {m}
                    {rec && <span className="ml-1 text-[8px] text-[#7fd1ff]/70">★</span>}
                  </button>
                );
              })}
          </div>
          <div className="mt-1.5 leading-4 text-[#7fd1ff]/70">
            {MATERIAL_NOTE[mat ?? materialOf(b.id)!.rec]}
          </div>
          <div className="mt-1 leading-4 text-[#7fd1ff]/40">
            วัสดุ = เรื่องความร้อน ไม่ใช่รส · ★ = ที่แนะนำ
          </div>
        </div>
      )}

      {agitationOf(b.id) && (
        <div className="mt-2 rounded border border-[#c9a6ff]/30 bg-[#c9a6ff]/5 p-2 text-[10px]">
          <div className="tracking-[0.15em] text-[#c9a6ff]/60">
            AGITATION — แอปเลือกให้คุมแค่ 1 อย่าง
          </div>
          <div className="mt-0.5 text-[12px] text-[#c9a6ff]">▸ {agitationOf(b.id)!.lever}</div>
          <div className="mt-1 leading-4 text-[#c9a6ff]/80">{agitationOf(b.id)!.how}</div>
          <div className="mt-1 leading-4 text-[#c9a6ff]/55">{agitationOf(b.id)!.why}</div>
          <div className="mt-1 leading-4 text-[#c9a6ff]/40">{agitationOf(b.id)!.ifChanged}</div>
        </div>
      )}

      <pre className="mt-3 overflow-x-auto text-[10px] leading-[1.15] text-[#00ff41]/70">
        {b.ascii}
      </pre>

      <div className="mt-3 space-y-1">
        <StatBar label="HANDLING" value={b.stats.handling} shown={shown(0)} />
        <StatBar label="FLOW SPEED" value={b.stats.flow} shown={shown(1)} />
        <StatBar label="TECHNIQUE" value={b.stats.technique} shown={shown(2)} />
        <StatBar label="FORGIVENESS" value={b.stats.forgiveness} shown={shown(3)} />
      </div>
      <p className="mt-1 text-[9px] leading-4 text-[#00ff41]/25">
        HANDLING สูง = คุมได้มาก แต่ให้อภัยน้อย · TECHNIQUE สูง = ต้องฝึกมาก
      </p>

      <div className="mt-3 grid gap-2 text-[10px]">
        <div className="rounded border border-[#00ff41]/20 p-2">
          <span className="text-[#00ff41]/50">REQUIRES</span>
          <div className="mt-0.5 text-[#00ff41]/75">{b.requires.join(" · ")}</div>
        </div>
        <div className="rounded border border-[#00ff41]/20 p-2">
          <span className="text-[#00ff41]/50">กาคอหงส์</span>
          <div className={`mt-0.5 ${b.gooseneck ? "text-[#00ff41]/75" : "text-[#7fd1ff]"}`}>
            {b.gooseneck ? "ต้องใช้กาคอหงส์" : "อุปกรณ์นี้ไม่จำเป็นต้องใช้กาคอหงส์"}
          </div>
        </div>
        <div className="rounded border border-[#ffd23f]/30 bg-[#ffd23f]/5 p-2">
          <span className="text-[#ffd23f]/70">WATCH OUT</span>
          <div className="mt-0.5 text-[#ffd23f]/85">{b.watchOut}</div>
        </div>
      </div>

      {steps.length > 0 && (
        <div className="mt-2 rounded border border-[#7fd1ff]/25 bg-[#7fd1ff]/5 p-2 text-[10px]">
          <span className="text-[#7fd1ff]/70">METHOD: {b.method.toUpperCase()}</span>
          <ul className="mt-1 space-y-0.5 text-[#7fd1ff]/80">
            {steps.map((s) => (
              <li key={s}>· {s}</li>
            ))}
          </ul>
          <p className="mt-1 text-[9px] text-[#7fd1ff]/45">
            timeline ของอุปกรณ์นี้สร้างตามวิธีสกัดข้างบนแล้ว (ไม่ยืมสูตรดริป) · เวลาเป็น TEAM DEFAULT
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Btn variant="primary" onClick={() => onDone(b)} disabled={!barDone}>
          {barDone ? "[ TAP TO CONTINUE ]" : "…"}
        </Btn>
        <Btn onClick={() => setStep("out")}>← เลือกตัวอื่น</Btn>
      </div>
      <p className="mt-3 text-[9px] leading-4 text-[#00ff41]/25">
        มีทั้งหมด {BREWERS.length} ตัวในฐานข้อมูล · สถิติเป็น TEAM RUBRIC ไม่ใช่สเปกผู้ผลิต
      </p>
    </div>
  );
}
