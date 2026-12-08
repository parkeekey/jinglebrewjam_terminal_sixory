"use client";

import { useMemo, useState } from "react";
import {
  brew,
  DESCRIPTORS,
  emptyScores,
  SCORE_FIELDS,
  type Prefs,
  type Recipe,
  type TasteProfile,
  type TasteScores,
} from "../../lib/foundation";
import { newProfileId } from "../../lib/storage";

/* ---------- shared bits ---------- */

export function Btn({
  children,
  onClick,
  variant = "ghost",
  disabled,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "danger";
  disabled?: boolean;
}) {
  const cls =
    variant === "primary"
      ? "border-[#00ff41]/70 bg-[#00ff41]/15 text-[#00ff41] hover:bg-[#00ff41]/25"
      : variant === "danger"
        ? "border-[#ff6b6b]/50 text-[#ff6b6b]/90 hover:bg-[#ff6b6b]/10"
        : "border-[#00ff41]/25 text-[#00ff41]/70 hover:bg-[#00ff41]/10";
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded border px-4 py-2.5 text-left text-[12px] tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${cls}`}
    >
      {children}
    </button>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-1.5 text-[10px] tracking-[0.2em] text-[#00ff41]/50">
      {children}
    </div>
  );
}

function ScoreRow({
  label,
  th,
  value,
  onChange,
}: {
  label: string;
  th: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 py-1">
      <div className="text-[12px]">
        <span className="text-[#00ff41]/80">{label}</span>
        <span className="ml-1 text-[#00ff41]/40">({th})</span>
      </div>
      <div className="flex gap-1">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            onClick={() => onChange(n)}
            className={`h-7 w-7 rounded border text-[11px] transition-colors ${
              value === n
                ? "border-[#00ff41] bg-[#00ff41]/25 text-[#00ff41]"
                : "border-[#00ff41]/20 text-[#00ff41]/40 hover:border-[#00ff41]/50"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

function Note({ children }: { children: React.ReactNode }) {
  return <p className="text-[10px] leading-4 text-[#00ff41]/35">{children}</p>;
}

/* ---------- home ---------- */

export function HomeMenu({
  profileCount,
  onNewTaste,
  onNewBrew,
  onProfiles,
}: {
  profileCount: number;
  onNewTaste: () => void;
  onNewBrew: () => void;
  onProfiles: () => void;
}) {
  return (
    <div className="card-in">
      <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">
        SENSORY DECODE TERMINAL
      </div>
      <h1 className="glow mt-1 text-2xl">JINGLE_TERMINAL</h1>
      <p className="mt-2 text-[12px] leading-5 text-[#00ff41]/55">
        ชิมกาแฟแบบ blind แล้วให้ระบบแปลง sensory ของคุณเป็นสูตรดริป
        <br />
        ไม่รู้ชื่อเมล็ด · ไม่ส่งข้อมูลออกเครื่องนี้
      </p>

      <div className="mt-6 flex flex-col gap-2">
        <Btn variant="primary" onClick={onNewTaste}>
          <span className="text-[13px]">[ NEW TASTE ]</span>
          <span className="mt-0.5 block text-[10px] normal-case tracking-normal text-[#00ff41]/50">
            บันทึกการชิม 0–5 · เก็บในเครื่องนี้
          </span>
        </Btn>
        <Btn onClick={onNewBrew}>
          <span className="text-[13px]">[ NEW BREW ]</span>
          <span className="mt-0.5 block text-[10px] normal-case tracking-normal text-[#00ff41]/50">
            สร้างสูตรดริปจากโปรไฟล์หรือคำถามสั้น ๆ
          </span>
        </Btn>
        <Btn onClick={onProfiles} disabled={profileCount === 0}>
          <span className="text-[13px]">[ LOAD TASTE PROFILE ]</span>
          <span className="mt-0.5 block text-[10px] normal-case tracking-normal text-[#00ff41]/50">
            {profileCount === 0
              ? "ยังไม่มีโปรไฟล์ในเครื่องนี้"
              : `${profileCount} โปรไฟล์ที่บันทึกไว้`}
          </span>
        </Btn>
      </div>

      <div className="mt-6">
        <Note>ทุกอย่างคำนวณในเบราว์เซอร์ เครื่องนี้เท่านั้น — ไม่มี request ออกนอกเครื่อง</Note>
      </div>
    </div>
  );
}

/* ---------- taste ---------- */

export function TasteForm({
  profiles,
  onSaved,
  onBack,
}: {
  profiles: TasteProfile[];
  onSaved: (p: TasteProfile) => void;
  onBack: () => void;
}) {
  const [label, setLabel] = useState("");
  const [scores, setScores] = useState<TasteScores>(emptyScores());
  const [descriptors, setDescriptors] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [source, setSource] = useState("");

  const loadExisting = (id: string) => {
    setSource(id);
    const p = profiles.find((x) => x.id === id);
    if (!p) return;
    setScores(p.scores);
    setDescriptors(p.descriptors);
    setNote(p.note ?? "");
    setLabel(p.label);
  };

  const toggle = (d: string) =>
    setDescriptors((prev) =>
      prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
    );

  const save = () => {
    const p: TasteProfile = {
      id: newProfileId(),
      label:
        label.trim() ||
        `TASTE-${new Date().toLocaleTimeString("th-TH", {
          hour: "2-digit",
          minute: "2-digit",
        })}`,
      createdAt: Date.now(),
      scores,
      descriptors,
      note: note.trim() || undefined,
    };
    onSaved(p);
  };

  return (
    <div className="card-in">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">
            NEW TASTE
          </div>
          <h2 className="glow text-xl">ชิมกาแฟ</h2>
        </div>
        <Btn onClick={onBack}>← กลับ</Btn>
      </div>
      <Note>
        ให้คะแนน 0 = ไม่ชอบเลย → 5 = ชอบมาก · ไม่มีผิดถูก เพราะเป็น sensory ของคุณคนเดียว
      </Note>

      {profiles.length > 0 && (
        <div className="mt-4">
          <Label>LOAD TASTE PROFILE เดิม (ถ้าต้องการ)</Label>
          <select
            value={source}
            onChange={(e) => loadExisting(e.target.value)}
            className="w-full rounded border border-[#00ff41]/25 bg-black/60 px-2 py-2 text-[12px] text-[#00ff41] outline-none"
          >
            <option value="">— เริ่มใหม่ —</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="mt-4">
        <Label>PROFILE NAME</Label>
        <input
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          placeholder="เช่น CUP-A, ตัวที่ 1"
          className="w-full rounded border border-[#00ff41]/25 bg-black/60 px-2 py-2 text-[12px] text-[#00ff41] outline-none placeholder:text-[#00ff41]/25"
        />
      </div>

      <div className="mt-4 rounded border border-[#00ff41]/20 p-3">
        <Label>SCORES 0–5</Label>
        {SCORE_FIELDS.map((f) => (
          <ScoreRow
            key={f.key}
            label={f.label}
            th={f.th}
            value={scores[f.key]}
            onChange={(v) => setScores((s) => ({ ...s, [f.key]: v }))}
          />
        ))}
      </div>

      <div className="mt-4">
        <Label>กลิ่น/รสที่รู้สึก (เลือกได้หลายอย่าง)</Label>
        <div className="flex flex-wrap gap-1.5">
          {DESCRIPTORS.map((d) => (
            <button
              key={d}
              onClick={() => toggle(d)}
              className={`rounded border px-2 py-1 text-[10px] tracking-wider ${
                descriptors.includes(d)
                  ? "border-[#00ff41] bg-[#00ff41]/15 text-[#00ff41]"
                  : "border-[#00ff41]/20 text-[#00ff41]/50"
              }`}
            >
              {d}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4">
        <Label>กลิ่นคล้ายอะไร (พิมพ์เองได้)</Label>
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="เช่น ดอกไม้, น้ำผึ้ง, ช็อกโกแลต"
          className="w-full rounded border border-[#00ff41]/25 bg-black/60 px-2 py-2 text-[12px] text-[#00ff41] outline-none placeholder:text-[#00ff41]/25"
        />
      </div>

      <div className="mt-5">
        <Btn variant="primary" onClick={save}>
          บันทึกโปรไฟล์ →
        </Btn>
      </div>
      <div className="mt-3">
        <Note>บันทึกใน localStorage ของเครื่องนี้ — โหลด/ลบได้ภายหลัง</Note>
      </div>
    </div>
  );
}

/* ---------- profiles ---------- */

export function ProfileList({
  profiles,
  onPick,
  onDelete,
  onBack,
}: {
  profiles: TasteProfile[];
  onPick: (p: TasteProfile) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
}) {
  return (
    <div className="card-in">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">
            TASTE PROFILES
          </div>
          <h2 className="glow text-xl">โปรไฟล์ในเครื่องนี้</h2>
        </div>
        <Btn onClick={onBack}>← กลับ</Btn>
      </div>

      {profiles.length === 0 ? (
        <p className="mt-6 text-[12px] text-[#00ff41]/45">ยังไม่มีโปรไฟล์ — ไปที่ NEW TASTE ก่อน</p>
      ) : (
        <div className="mt-4 flex flex-col gap-2">
          {profiles.map((p) => (
            <div key={p.id} className="rounded border border-[#00ff41]/20 p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-[13px] text-[#00ff41]">{p.label}</div>
                  <div className="text-[10px] text-[#00ff41]/40">
                    {new Date(p.createdAt).toLocaleString("th-TH")}
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <Btn onClick={() => onPick(p)}>ใช้โปรไฟล์นี้</Btn>
                  <Btn variant="danger" onClick={() => onDelete(p.id)}>
                    ลบ
                  </Btn>
                </div>
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-[#00ff41]/55">
                {SCORE_FIELDS.map((f) => (
                  <span key={f.key}>
                    {f.label} {p.scores[f.key]}
                  </span>
                ))}
              </div>
              {p.descriptors.length > 0 && (
                <div className="mt-1 text-[10px] text-[#00ff41]/45">
                  {p.descriptors.join(" · ")}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ---------- brew flow ---------- */

type Step = "mode" | "source" | "prefs" | "result";

export function BrewFlow({
  initialProfile,
  profiles,
  onHome,
}: {
  initialProfile: TasteProfile | null;
  profiles: TasteProfile[];
  onHome: () => void;
}) {
  const [mode, setMode] = useState<"beginner" | "pro" | null>(null);
  const [profile, setProfile] = useState<TasteProfile | null>(initialProfile);
  const [step, setStep] = useState<Step>(initialProfile ? "prefs" : "mode");
  const [prefs, setPrefs] = useState<Prefs>({ taste: "balanced", strength: "medium" });

  const reset = () => {
    setMode(null);
    setProfile(initialProfile);
    setPrefs({ taste: "balanced", strength: "medium" });
    setStep(initialProfile ? "prefs" : "mode");
  };

  if (step === "mode") {
    return (
      <div className="card-in">
        <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">NEW BREW</div>
        <h2 className="glow text-xl">คุณคือสายไหน?</h2>
        <p className="mt-2 text-[12px] leading-5 text-[#00ff41]/55">
          ถามก่อนเพื่อปรับคำแนะนำให้เหมาะกับคุณ
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <Btn
            variant="primary"
            onClick={() => {
              setMode("beginner");
              setStep("source");
            }}
          >
            เพิ่งเริ่มทำกาแฟ (Beginner)
            <span className="mt-0.5 block text-[10px] normal-case tracking-normal text-[#00ff41]/50">
              อธิบายทีละขั้น ไม่ต้องตั้งค่าอะไร
            </span>
          </Btn>
          <Btn
            onClick={() => {
              setMode("pro");
              setStep("source");
            }}
          >
            ทำกาแฟมาก่อนแล้ว (Pro Brewer)
            <span className="mt-0.5 block text-[10px] normal-case tracking-normal text-[#00ff41]/50">
              ปรับ dose / ratio / temp ได้เอง
            </span>
          </Btn>
        </div>
        <div className="mt-4">
          <Btn onClick={onHome}>← กลับหน้าหลัก</Btn>
        </div>
      </div>
    );
  }

  if (step === "source") {
    return (
      <div className="card-in">
        <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">NEW BREW</div>
        <h2 className="glow text-xl">ใช้ผลชิมจากไหน?</h2>
        <div className="mt-4 flex flex-col gap-2">
          {profiles.map((p) => (
            <Btn
              key={p.id}
              onClick={() => {
                setProfile(p);
                setStep("prefs");
              }}
            >
              {p.label}
              <span className="mt-0.5 block text-[10px] normal-case tracking-normal text-[#00ff41]/50">
                acidity {p.scores.acidity} · sweetness {p.scores.sweetness} · body{" "}
                {p.scores.body}
              </span>
            </Btn>
          ))}
          <Btn
            onClick={() => {
              setProfile(null);
              setStep("prefs");
            }}
          >
            ยังไม่ได้ชิม — ตอบคำถามเร็ว ๆ
            <span className="mt-0.5 block text-[10px] normal-case tracking-normal text-[#00ff41]/50">
              ใช้แค่ความชอบของคุณ
            </span>
          </Btn>
        </div>
        <div className="mt-4">
          <Btn onClick={() => setStep("mode")}>← ย้อนกลับ</Btn>
        </div>
      </div>
    );
  }

  if (step === "prefs") {
    return (
      <div className="card-in">
        <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">NEW BREW</div>
        <h2 className="glow text-xl">อยากได้โทนไหน?</h2>
        <div className="mt-4">
          <Label>รสชาติ</Label>
          <div className="flex gap-2">
            {(["sweet", "balanced", "sour"] as const).map((t) => (
              <Btn
                key={t}
                variant={prefs.taste === t ? "primary" : "ghost"}
                onClick={() => setPrefs((p) => ({ ...p, taste: t }))}
              >
                {t === "sweet" ? "หวาน" : t === "sour" ? "เปรี้ยว" : "สมดุล"}
              </Btn>
            ))}
          </div>
        </div>
        <div className="mt-4">
          <Label>ความเข้ม</Label>
          <div className="flex gap-2">
            {(["light", "medium", "strong"] as const).map((s) => (
              <Btn
                key={s}
                variant={prefs.strength === s ? "primary" : "ghost"}
                onClick={() => setPrefs((p) => ({ ...p, strength: s }))}
              >
                {s === "light" ? "เบา" : s === "strong" ? "เข้ม" : "กลาง"}
              </Btn>
            ))}
          </div>
        </div>

        {profile && (
          <div className="mt-4 rounded border border-[#00ff41]/20 p-3 text-[11px] text-[#00ff41]/70">
            ใช้โปรไฟล์: <span className="text-[#00ff41]">{profile.label}</span>
            {profile.descriptors.length > 0 && (
              <span className="text-[#00ff41]/45"> · {profile.descriptors.join(", ")}</span>
            )}
          </div>
        )}

        <div className="mt-5">
          <Btn variant="primary" onClick={() => setStep("result")}>
            สร้างสูตร →
          </Btn>
        </div>
        <div className="mt-3">
          <Btn onClick={() => setStep(initialProfile ? "prefs" : "source")}>← ย้อนกลับ</Btn>
        </div>
      </div>
    );
  }

  return (
    <Result
      mode={mode ?? "beginner"}
      prefs={prefs}
      profile={profile}
      onRestart={reset}
      onHome={onHome}
    />
  );
}

/* ---------- result ---------- */

const BAND_STYLE: Record<Recipe["confidence"]["band"], string> = {
  high: "text-[#00ff41] border-[#00ff41]/60",
  medium: "text-[#ffd23f] border-[#ffd23f]/60",
  low: "text-[#ff6b6b] border-[#ff6b6b]/60",
};

function clock(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function secOf(t: string): number {
  const [m, s] = t.split(":").map((x) => parseInt(x, 10) || 0);
  return m * 60 + s;
}

type TimelineRow = {
  fromT: string;
  toT: string;
  dur: number;
  label: string;
  g: number;
  pct: number;
};

function buildTimeline(r: Recipe): TimelineRow[] {
  const totalParts = r.total.split(/[–-]/).map((x) => x.trim());
  const pourEnd = secOf(totalParts[0] ?? "2:45");
  const doneEnd = secOf(totalParts[1] ?? totalParts[0] ?? "3:00");

  const bloomG =
    parseInt(r.bloom.match(/(\d+)\s*g/)?.[1] ?? "", 10) ||
    Math.round(r.doseG * 2.5);

  const raw: { from: number; to: number; label: string; g: number }[] = [
    { from: 0, to: secOf(r.pours[0]?.at ?? "0:45"), label: "BLOOM", g: bloomG },
  ];

  r.pours.forEach((p, i) => {
    const from = secOf(p.at);
    const to = i + 1 < r.pours.length ? secOf(r.pours[i + 1].at) : pourEnd;
    raw.push({
      from,
      to,
      label: i === r.pours.length - 1 ? "FINAL POUR" : `POUR ${i + 1}`,
      g: parseInt(p.toG.replace(/\D/g, ""), 10) || 0,
    });
  });

  raw.push({ from: pourEnd, to: doneEnd, label: "จบกระบวนการ", g: 0 });

  return raw.map((row) => ({
    fromT: clock(row.from),
    toT: clock(row.to),
    dur: Math.max(0, row.to - row.from),
    label: row.label,
    g: row.g,
    pct: Math.round((row.g / r.waterG) * 100),
  }));
}

function Result({
  mode,
  prefs,
  profile,
  onRestart,
  onHome,
}: {
  mode: "beginner" | "pro";
  prefs: Prefs;
  profile: TasteProfile | null;
  onRestart: () => void;
  onHome: () => void;
}) {
  const [doseG, setDoseG] = useState<number | "">(20);
  const [ratio, setRatio] = useState<number | "">("");
  const [tempC, setTempC] = useState<number | "">("");

  const recipe = useMemo(
    () =>
      brew(profile, prefs, {
        doseG: typeof doseG === "number" ? doseG : undefined,
        ratio: typeof ratio === "number" ? ratio : undefined,
        tempC: typeof tempC === "number" ? tempC : undefined,
      }),
    [profile, prefs, doseG, ratio, tempC]
  );

  return (
    <div className="card-in">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">
            BREW DECODED
          </div>
          <h2 className="glow text-lg">{profile ? profile.label : "QUICK BREW"}</h2>
        </div>
        <div className="text-right">
          <div className="text-[8px] tracking-[0.2em] text-[#00ff41]/40">
            CONFIDENT (มั่นใจ)
          </div>
          <span
            className={`mt-0.5 inline-block rounded border px-2 py-0.5 text-[11px] tracking-widest ${BAND_STYLE[recipe.confidence.band]}`}
          >
            {recipe.confidence.low}–{recipe.confidence.high}%
          </span>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        <Tag>{mode === "pro" ? "PRO" : "BEGINNER"}</Tag>
        <Tag accent>
          {prefs.taste === "sweet" ? "SWEET" : prefs.taste === "sour" ? "SOUR" : "BALANCED"}
        </Tag>
        <Tag>{prefs.strength.toUpperCase()}</Tag>
        {profile?.descriptors.map((d) => (
          <Tag key={d}>{d}</Tag>
        ))}
      </div>

      {profile && (
        <div className="mt-3 space-y-1">
          {SCORE_FIELDS.map((f) => (
            <div key={f.key} className="flex items-center gap-2 text-[10px]">
              <span className="w-16 shrink-0 text-[#00ff41]/50">{f.label}</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded bg-[#00ff41]/10">
                <div
                  className="h-full rounded bg-[#00ff41]/80"
                  style={{ width: `${(profile.scores[f.key] / 5) * 100}%` }}
                />
              </div>
              <span className="w-3 text-right text-[#00ff41]/60">{profile.scores[f.key]}</span>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-2 text-[12px]">
        <Readout label="DOSE" value={`${recipe.doseG} g`} />
        <Readout label="WATER" value={`${recipe.waterG} g`} />
        <Readout label="RATIO" value={`1:${recipe.ratio}`} />
        <Readout label="TEMP" value={`${recipe.tempC} °C`} />
        <Readout label="GRIND" value={recipe.grind} />
        <Readout label="CLICKS" value={recipe.clicks} />
        <Readout label="BLOOM" value={recipe.bloom} />
        <Readout label="TOTAL" value={recipe.total} />
      </div>

      <div className="mt-4 text-[12px]">
        <div className="text-[10px] tracking-[0.2em] text-[#00ff41]/50">POUR TIMELINE</div>
        <table className="mt-2 w-full table-fixed border-collapse text-[11px]">
          <thead>
            <tr className="text-[9px] tracking-wider text-[#00ff41]/40">
              <th className="w-[32%] pb-1 text-left font-normal">STEP</th>
              <th className="w-[28%] pb-1 text-left font-normal">TIME</th>
              <th className="w-[12%] pb-1 text-right font-normal">DUR</th>
              <th className="w-[16%] pb-1 text-right font-normal">WATER</th>
              <th className="w-[12%] pb-1 text-right font-normal">IN</th>
            </tr>
          </thead>
          <tbody>
            {buildTimeline(recipe).map((row) => (
              <tr key={row.label} className="border-t border-[#00ff41]/12">
                <td className="py-1.5 pr-1 text-[11px] text-[#00ff41]">{row.label}</td>
                <td className="whitespace-nowrap py-1.5 text-[10px] text-[#00ff41]/55">
                  {row.fromT}–{row.toT}
                </td>
                <td className="py-1.5 text-right text-[10px] text-[#00ff41]/70">
                  {row.dur}s
                </td>
                <td className="py-1.5 text-right text-[11px] text-[#00ff41]/80">
                  {row.g > 0 ? `${row.g} g` : "—"}
                </td>
                <td className="py-1.5 text-right text-[11px] text-[#00ff41]">
                  {row.g > 0 ? `${row.pct}%` : ""}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-2 text-[10px] text-[#00ff41]/35">
          WATER = น้ำสะสม · IN = % ของน้ำทั้งหมด · DUR = เวลาที่ใช้ในขั้นนั้น (วินาที)
        </p>
      </div>

      <div className="mt-3 border-t border-[#00ff41]/15 pt-3 text-[11px]">
        <div className="text-[#00ff41]/50">WHY (จาก rule table)</div>
        <ul className="mt-1 space-y-1">
          {recipe.notes.map((n) => (
            <li key={n} className="text-[#00ff41]/70">
              · {n}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-3 border-t border-[#00ff41]/15 pt-3 text-[11px]">
        <div className="text-[#00ff41]/50">DIAL-IN</div>
        <p className="mt-1 text-[#ffd23f]">เปรี้ยวไป → {recipe.dialIn.tooSour}</p>
        <p className="text-[#ff9f43]">ขมไป → {recipe.dialIn.tooBitter}</p>
      </div>

      {mode === "beginner" && (
        <div className="mt-3 rounded border border-[#00ff41]/20 p-3 text-[11px] leading-5 text-[#00ff41]/60">
          <span className="text-[#00ff41]">BEGINNER TIPS</span>
          <br />1. ตวงกาแฟ 20 g บดให้ละเอียดตามที่บอก
          <br />2. ใส่น้ำ 50 g รอ 40 วิ (bloom)
          <br />3. เทตาม timeline ให้ครบ แล้วรอจนน้ำหยุด
        </div>
      )}

      {mode === "pro" && (
        <div className="mt-3 rounded border border-[#00ff41]/20 p-3">
          <Label>PRO ADJUST</Label>
          <div className="grid grid-cols-3 gap-2 text-[11px]">
            <NumInput
              label="dose"
              value={doseG}
              min={15}
              max={25}
              onChange={setDoseG}
            />
            <NumInput
              label="ratio"
              value={ratio}
              min={12}
              max={19}
              placeholder={`${recipe.ratio}`}
              onChange={setRatio}
            />
            <NumInput
              label="temp"
              value={tempC}
              min={80}
              max={98}
              placeholder={`${recipe.tempC}`}
              onChange={setTempC}
            />
          </div>
          <p className="mt-2 text-[10px] text-[#00ff41]/40">
            ตัวเลขที่แก้จะคำนวณน้ำและ timeline ใหม่ทันที (เฉพาะในเครื่อง)
          </p>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Btn onClick={onRestart}>เริ่มใหม่</Btn>
        <Btn onClick={onHome}>กลับหน้าหลัก</Btn>
      </div>
      <div className="mt-3">
        <Note>confidence เป็นการประเมินจากข้อมูลที่มี ไม่ใช่ความแม่นยำที่วัดได้</Note>
      </div>
    </div>
  );
}

function Tag({ children, accent }: { children: React.ReactNode; accent?: boolean }) {
  return (
    <span
      className={`rounded border px-1.5 py-0.5 text-[10px] uppercase tracking-wider ${
        accent
          ? "border-[#00ff41]/50 bg-[#00ff41]/10 text-[#00ff41]"
          : "border-[#00ff41]/25 text-[#00ff41]/70"
      }`}
    >
      {children}
    </span>
  );
}

function Readout({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-[#00ff41]/20 bg-[#00ff41]/5 px-2 py-1.5">
      <div className="text-[9px] tracking-[0.15em] text-[#00ff41]/45">{label}</div>
      <div className="text-[12px] text-[#00ff41]">{value}</div>
    </div>
  );
}

function NumInput({
  label,
  value,
  min,
  max,
  placeholder,
  onChange,
}: {
  label: string;
  value: number | "";
  min: number;
  max: number;
  placeholder?: string;
  onChange: (v: number | "") => void;
}) {
  return (
    <label className="block">
      <span className="text-[10px] tracking-[0.15em] text-[#00ff41]/45">{label}</span>
      <input
        type="number"
        value={value}
        min={min}
        max={max}
        placeholder={placeholder}
        onChange={(e) => {
          const raw = e.target.value;
          if (raw === "") return onChange("");
          const n = Number(raw);
          if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
        }}
        className="mt-0.5 w-full rounded border border-[#00ff41]/25 bg-black/60 px-2 py-1.5 text-[12px] text-[#00ff41] outline-none"
      />
    </label>
  );
}
