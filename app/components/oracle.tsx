"use client";

import { useEffect, useMemo, useState } from "react";
import type { TasteProfile } from "../../lib/foundation";
import {
  bar,
  bioOf,
  materialOf,
  methodSteps,
  type Brewer,
  type TasteKey,
} from "../../lib/brewers";
import {
  oraclePick,
  RANK,
  SKILLS,
  TASTE_TH,
  tasteKeyOf,
  type SkillLevel,
} from "../../lib/oracle";
import { Btn } from "./views";

const CLASS_STYLE: Record<Brewer["cls"], string> = {
  CONICAL: "text-[#ffcc66]/85 border-[#ffcc66]/40",
  FLAT: "text-[#7fd1ff]/85 border-[#7fd1ff]/40",
  WEDGE: "text-[#c9a6ff]/85 border-[#c9a6ff]/40",
  TUBE: "text-[#ff9f43]/85 border-[#ff9f43]/40",
  RADIAL: "text-[#00ff41]/80 border-[#00ff41]/40",
};

const TASTE_OPTIONS: { key: TasteKey; label: string }[] = [
  { key: "sweet", label: "หวาน" },
  { key: "balanced", label: "สมดุล" },
  { key: "sour", label: "เปรี้ยว/หอม" },
];

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-2 text-[10px]">
      <span className="w-[76px] shrink-0 tracking-wider text-[#00ff41]/45">{label}</span>
      <span className="font-mono text-[11px] tracking-tighter text-[#00ff41]">{bar(value)}</span>
      <span className="w-6 text-right text-[#00ff41]/70">{value}</span>
    </div>
  );
}

type Stage = "assess" | "taste" | "scan" | "reveal";

export function OraclePick({
  profile,
  initialSkill = 3,
  initialTaste = null,
  cups = 2,
  askSkill = false,
  askTaste = false,
  onDone,
  onBack,
  backLabel = "← กลับ",
  onBrowse,
}: {
  profile: TasteProfile | null;
  initialSkill?: SkillLevel;
  initialTaste?: TasteKey | null;
  cups?: 1 | 2 | 4 | 6;
  askSkill?: boolean;
  askTaste?: boolean;
  onDone: (b: Brewer, skill: SkillLevel, taste: TasteKey) => void;
  onBack?: () => void;
  backLabel?: string;
  onBrowse?: () => void;
}) {
  const tasted = useMemo(() => tasteKeyOf(profile), [profile]);
  const [skill, setSkill] = useState<SkillLevel>(initialSkill);
  const [taste, setTaste] = useState<TasteKey>(initialTaste ?? tasted ?? "balanced");
  const [stage, setStage] = useState<Stage>(
    askSkill ? "assess" : askTaste ? "taste" : "scan"
  );
  const [scanStep, setScanStep] = useState(0);
  const [roll, setRoll] = useState(0);
  const [more, setMore] = useState(false);

  const read = useMemo(() => oraclePick({ skill, taste, cups }), [skill, taste, cups]);
  const pick = read.candidates[roll % read.candidates.length];
  const rank = RANK[read.rank];

  const scanLines = useMemo(
    () => [
      "SENSORY BUFFER ▸ READ OK",
      profile ? `PROFILE ▸ ${profile.label}` : "PROFILE ▸ ไม่มีข้อมูลชิม",
      `SKILL MATRIX ▸ LV.${skill}/5 ${SKILLS[skill].label}`,
      `TASTE TARGET ▸ ${TASTE_TH[taste]}`,
      "MATCHING DEVICES ▸ 4 SLOTS",
      `VERDICT ▸ ${rank.th}`,
    ],
    [profile, skill, taste, rank.th]
  );

  useEffect(() => {
    if (stage !== "scan") return;
    setScanStep(0);
    const id = window.setInterval(() => {
      setScanStep((v) => (v >= scanLines.length ? v : v + 1));
    }, 230);
    return () => window.clearInterval(id);
  }, [stage, scanLines.length]);

  useEffect(() => {
    if (stage !== "scan" || scanStep < scanLines.length) return;
    const t = window.setTimeout(() => setStage("reveal"), 420);
    return () => window.clearTimeout(t);
  }, [stage, scanStep, scanLines.length]);

  // one shared back row so every stage can be left without hunting for a link
  const backRow = (
    <div className="mt-3 flex flex-wrap gap-2">
      {stage !== "assess" && askSkill && (
        <Btn onClick={() => setStage("assess")}>← เปลี่ยนระดับมือ</Btn>
      )}
      {stage !== "taste" && stage !== "assess" && askTaste && (
        <Btn onClick={() => setStage("taste")}>← เปลี่ยนรสชาติ</Btn>
      )}
      {onBack && <Btn onClick={onBack}>{backLabel}</Btn>}
    </div>
  );

  if (stage === "assess") {
    return (
      <div className="card-in">
        <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">
          THE ORACLE · ระบบเทพพยากรณ์
        </div>
        <h2 className="glow mt-1 text-xl">ให้เทพพยากรณ์อ่านมือคุณ</h2>
        <p className="mt-2 text-[12px] leading-5 text-[#00ff41]/55">
          เลือกระดับมือ · แล้วเทพพยากรณ์จะเลือกอุปกรณ์ให้{" "}
          <span className="text-[#00ff41]">1 ตัว</span> พร้อมเริ่มชงเลย
        </p>

        <div className="mt-5">
          <div className="mb-1.5 text-[10px] tracking-[0.2em] text-[#00ff41]/50">
            01 · มือคุณอยู่ระดับไหน?
          </div>
          <div className="flex flex-col gap-1.5">
            {([1, 2, 3, 4, 5] as const).map((n) => (
              <button
                key={n}
                onClick={() => setSkill(n)}
                className={`flex items-baseline justify-between gap-2 rounded border px-3 py-2 text-left text-[12px] transition-colors ${
                  skill === n
                    ? "border-[#00ff41] bg-[#00ff41]/20 text-[#00ff41]"
                    : "border-[#00ff41]/20 text-[#00ff41]/55"
                }`}
              >
                <span>
                  {n} · {SKILLS[n].label}
                </span>
                <span className="text-[10px] text-[#00ff41]/45">{SKILLS[n].th}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <Btn
            variant="primary"
            onClick={() => setStage(askTaste ? "taste" : "scan")}
          >
            [ ต่อไป ▸ ]
          </Btn>
        </div>
        {backRow}

        <p className="mt-3 text-[9px] leading-4 text-[#00ff41]/25">
          เทพพยากรณ์ = ตารางกฎในเครื่องนี้ ไม่ใช่โมเดลทำนาย · ไม่มีการส่งข้อมูลออก
        </p>
      </div>
    );
  }

  if (stage === "taste") {
    return (
      <div className="card-in">
        <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">
          THE ORACLE · ระบบเทพพยากรณ์
        </div>
        <h2 className="glow mt-1 text-xl">อยากได้รสชาติแบบไหน?</h2>
        <p className="mt-2 text-[12px] leading-5 text-[#00ff41]/55">
          บอกโทนที่อยากได้ · เทพพยากรณ์จะอ่านมือคุณ + ที่เพิ่งชิมมา แล้วเลือกให้ 1 ตัว
        </p>

        <div className="mt-4">
          <div className="mb-1.5 text-[10px] tracking-[0.2em] text-[#00ff41]/50">
            01 · โทนรสที่อยากได้
          </div>
          <div className="flex gap-1.5">
            {TASTE_OPTIONS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTaste(t.key)}
                className={`flex-1 rounded border py-2 text-[11px] transition-colors ${
                  taste === t.key
                    ? "border-[#00ff41] bg-[#00ff41]/20 text-[#00ff41]"
                    : "border-[#00ff41]/20 text-[#00ff41]/45"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {tasted && (
            <p className="mt-1.5 text-[10px] leading-4 text-[#00ff41]/35">
              จากที่ชิมมา ▸ {TASTE_TH[tasted]}
              {tasted !== taste && (
                <button
                  onClick={() => setTaste(tasted)}
                  className="ml-2 rounded border border-[#00ff41]/30 px-1.5 py-0.5 text-[9px] text-[#00ff41]/60"
                >
                  ใช้ค่านี้
                </button>
              )}
            </p>
          )}
        </div>

        <div className="mt-4 rounded border border-[#00ff41]/20 p-2 text-[10px] leading-5 text-[#00ff41]/55">
          <div>
            อ่านจาก ▸{" "}
            {profile ? profile.label : "ยังไม่มีถ้วยที่ชิม (อ่านจากระดับมือ)"}
          </div>
          <div>มือ ▸ LV.{skill}/5 · {SKILLS[skill].label}</div>
          <div>
            ถ้วยที่วางแผน ▸ {cups} ถ้วย (~{read.need} ml)
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <Btn variant="primary" onClick={() => setStage("scan")}>
            [ ให้เทพพยากรณ์เลือก ▸ ]
          </Btn>
        </div>
        {backRow}
      </div>
    );
  }

  if (stage === "scan") {
    return (
      <div className="card-in">
        <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">
          THE ORACLE · กำลังอ่าน
        </div>
        <h2 className="glow mt-1 text-lg">อ่านมือและถ้วย…</h2>
        <div className="mt-4 space-y-1 font-mono text-[11px] leading-5">
          {scanLines.slice(0, scanStep).map((line) => (
            <div key={line} className="text-[#00ff41]/75">
              {line}
            </div>
          ))}
          {scanStep < scanLines.length && (
            <div className="text-[#00ff41]/70">
              <span className="animate-pulse">█</span>
            </div>
          )}
        </div>
        <div className="mt-4 h-1 overflow-hidden rounded bg-[#00ff41]/10">
          <div
            className="h-full bg-[#00ff41]/70 transition-all duration-200"
            style={{
              width: `${Math.round(
                (Math.min(scanStep, scanLines.length) / scanLines.length) * 100
              )}%`,
            }}
          />
        </div>
        <div className="mt-4">
          <Btn onClick={() => setStage("reveal")}>ข้ามการอ่าน ▸</Btn>
        </div>
        {backRow}
      </div>
    );
  }

  return (
    <div className="card-in">
      <div className="flex items-start justify-between gap-2">
        <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">
          THE ORACLE · ระบบเทพพยากรณ์
        </div>
        <span className="shrink-0 rounded border border-[#ffd23f]/50 bg-[#ffd23f]/10 px-1.5 py-0.5 text-[8px] tracking-[0.15em] text-[#ffd23f]">
          LV.{read.skill} · {read.rank}
        </span>
      </div>

      <div className="mt-3 text-[10px] tracking-[0.2em] text-[#00ff41]/40">
        เทพพยากรณ์เลือกให้ 1 ตัว
      </div>
      <h2 className="glow mt-1 text-2xl">{pick.brewer.name}</h2>
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        <span
          className={`rounded border px-1.5 py-0.5 text-[8px] tracking-[0.15em] ${CLASS_STYLE[pick.brewer.cls]}`}
        >
          {pick.brewer.cls}
        </span>
        <span className="text-[10px] tracking-[0.12em] text-[#00ff41]/45">
          {pick.brewer.method} · {pick.brewer.cups} CUPS · กระดาษ {pick.brewer.paper}
        </span>
      </div>

      <p className="mt-3 border-l-2 border-[#ffd23f]/50 pl-2 text-[12px] leading-5 text-[#ffd23f]/90">
        “{rank.prophecy}”
        <span className="mt-1 block text-[9px] tracking-wider text-[#ffd23f]/40">— {rank.read}</span>
      </p>

      <pre className="mt-3 overflow-x-auto text-[10px] leading-[1.15] text-[#00ff41]/70">
        {pick.brewer.ascii}
      </pre>

      <div className="mt-3 space-y-1">
        <Stat label="HANDLING" value={pick.brewer.stats.handling} />
        <Stat label="FLOW SPEED" value={pick.brewer.stats.flow} />
        <Stat label="TECHNIQUE" value={pick.brewer.stats.technique} />
        <Stat label="FORGIVENESS" value={pick.brewer.stats.forgiveness} />
      </div>

      <div className="mt-3 rounded border border-[#00ff41]/20 p-2">
        <div className="text-[9px] tracking-[0.2em] text-[#00ff41]/45">ทำไมตัวนี้</div>
        <ul className="mt-1 space-y-1 text-[11px] leading-4 text-[#00ff41]/75">
          {pick.why.map((w) => (
            <li key={w}>· {w}</li>
          ))}
        </ul>
      </div>

      <p className="mt-2 text-[10px] leading-4 text-[#00ff41]/60">
        <span className="text-[#00ff41]/40">อ่านสั้น ๆ ▸</span> {bioOf(pick.brewer.id)}
      </p>

      {materialOf(pick.brewer.id) && (
        <div className="mt-2 rounded border border-[#7fd1ff]/30 bg-[#7fd1ff]/5 p-2 text-[10px] leading-4">
          <div className="tracking-[0.15em] text-[#7fd1ff]/55">MATERIAL ที่แนะนำ</div>
          <div className="text-[12px] text-[#7fd1ff]">
            ▸ {materialOf(pick.brewer.id)!.suggested}
          </div>
          <div className="mt-0.5 text-[#7fd1ff]/70">{materialOf(pick.brewer.id)!.why}</div>
        </div>
      )}

      {methodSteps(pick.brewer).length > 0 && (
        <div className="mt-2 rounded border border-[#7fd1ff]/25 bg-[#7fd1ff]/5 p-2 text-[10px]">
          <span className="text-[#7fd1ff]/70">METHOD: {pick.brewer.method.toUpperCase()}</span>
          <ul className="mt-1 space-y-0.5 text-[#7fd1ff]/80">
            {methodSteps(pick.brewer).map((s) => (
              <li key={s}>· {s}</li>
            ))}
          </ul>
        </div>
      )}

      {pick.brewer.method === "percolation" && (
        <p className="mt-2 rounded border border-[#ffd23f]/30 bg-[#ffd23f]/5 px-2 py-1.5 text-[10px] leading-4 text-[#ffd23f]/85">
          ⚠ {pick.brewer.watchOut}
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        <Btn variant="primary" onClick={() => onDone(pick.brewer, skill, taste)}>
          [ เริ่มชงเลย ▸ ]
        </Btn>
      </div>
      <p className="mt-1 text-[10px] text-[#00ff41]/40">
        กดแล้วเข้าสูตร + timeline + timer ของตัวนี้ทันที
      </p>
      {backRow}

      <div className="mt-5 border-t border-[#00ff41]/10 pt-2">
        <button
          onClick={() => setMore((v) => !v)}
          className="text-[9px] tracking-[0.15em] text-[#00ff41]/25 transition-colors hover:text-[#00ff41]/50"
        >
          {more ? "▴ ซ่อนทางออก" : "▾ ทางออก"}
        </button>
        {more && (
          <div className="mt-2 flex flex-col gap-1.5">
            <div className="text-[9px] leading-4 text-[#00ff41]/30">
              ลำดับสำรอง {roll + 1}/{read.candidates.length} — ไม่ใช่คำทำนายใหม่
              เป็นตัวถัดไปในลำดับของเทพพยากรณ์
            </div>
            <div className="flex flex-wrap gap-1.5">
              <Btn onClick={() => setRoll((r) => r + 1)}>⟲ ตัวถัดไปในลำดับ</Btn>
              {onBrowse && <Btn onClick={onBrowse}>▸ เลือกอุปกรณ์เองทั้งหมด</Btn>}
            </div>
          </div>
        )}
      </div>

      <p className="mt-3 text-[9px] leading-4 text-[#00ff41]/25">
        เทพพยากรณ์ = ตารางกฎในเครื่องนี้ ไม่ใช่โมเดลทำนาย · ไม่มีการส่งข้อมูลออก ·
        ตัวเลขเป็น TEAM RUBRIC ยังไม่ได้วัดหน้างาน
      </p>
    </div>
  );
}
