"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  brew,
  DESCRIPTORS,
  emptyScores,
  POUR_RATE,
  pourRateMid,
  SCORE_FIELDS,
  type Level,
  type Prefs,
  type Recipe,
  type TasteProfile,
  type TasteScores,
} from "../../lib/foundation";
import { newProfileId } from "../../lib/storage";
import { championRef, clockShort } from "../../lib/champion";
import { CupArt, TasteMeter } from "./taste-art";
import { BrewIntro } from "./brew-art";
import { encodeShare } from "../../lib/share";
import { ShareBlock } from "./share";
import { EquipmentPick } from "./equipment";
import { OraclePick } from "./oracle";
import { skillFromMode, tasteKeyOf } from "../../lib/oracle";
import { BrewTimer } from "./brew-timer";
import { tuneFrom, type Tuning } from "../../lib/sensory";
import { crossRef, grindMicrons, GRINDERS } from "../../lib/grinders";
import {
  DEFAULT_BREW_VALIDATION_CONFIG,
  formatFlowRate,
  paceNoteOf,
  pourTechniqueOf,
  recommendPourDurationSec,
  validatePercolationRecipe,
  validatePlanSteps,
  shouldReduceSwirl,
  type BrewValidationConfig,
  type NormalizedStep,
  type PlanStepLike,
} from "../../lib/brew-validation";
import {
  agitationOf,
  dialInSweet,
  fitToBrewer,
  methodPlan,
  methodSteps,
  variantsOf,
  type Brewer,
  type MethodPlan,
  type PlanKind,
} from "../../lib/brewers";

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
  userName,
  userLevel,
  profileCount,
  onNewTaste,
  onNewBrew,
  onOracle,
  onProfiles,
  onImport,
  onRename,
}: {
  userName?: string;
  userLevel?: number;
  profileCount: number;
  onNewTaste: () => void;
  onNewBrew: () => void;
  onOracle: () => void;
  onProfiles: () => void;
  onImport: () => void;
  onRename: () => void;
}) {
  return (
    <div className="card-in">
      <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">
        SENSORY DECODE TERMINAL
      </div>
      <h1 className="glow mt-1 text-2xl">JINGLE_TERMINAL</h1>
      <div className="mt-1 break-words text-[11px] tracking-[0.15em] text-[#00ff41]/70">
        {userName ? `WELCOME, ${userName.toUpperCase()} ▸` : "WELCOME, GUEST ▸"}
        {typeof userLevel === "number" && userLevel > 0 && (
          <span className="ml-2 rounded border border-[#00ff41]/25 px-1.5 py-0.5 text-[9px] tracking-wider text-[#00ff41]/50">
            LV.{userLevel}
          </span>
        )}
        <button
          onClick={onRename}
          title="เปลี่ยนชื่อ"
          className="ml-2 rounded border border-[#00ff41]/20 px-1.5 py-0.5 text-[9px] text-[#00ff41]/40"
        >
          ✎
        </button>
      </div>
      <p className="mt-2 text-[12px] leading-5 text-[#00ff41]/55">
        ชิมกาแฟแบบ blind แล้วให้ระบบแปลง sensory ของคุณเป็นสูตรดริป
        <br />
        ไม่รู้ชื่อเมล็ด · ไม่ส่งข้อมูลออกเครื่องนี้
      </p>

      <div className="mt-3 flex flex-wrap gap-1.5">
        <span className="rounded border border-[#ffcc66]/40 bg-[#ffcc66]/5 px-2 py-1 text-[10px] tracking-wider text-[#ffcc66]/85">
          DRIP / V60 ONLY
        </span>
        <span className="rounded border border-[#00ff41]/20 px-2 py-1 text-[10px] tracking-wider text-[#00ff41]/50">
          NO LOGIN · NO DATA SENT
        </span>
      </div>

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
        <Btn onClick={onOracle}>
          <span className="text-[13px]">[ THE ORACLE · เทพพยากรณ์ ]</span>
          <span className="mt-0.5 block text-[10px] normal-case tracking-normal text-[#00ff41]/50">
            ให้ระบบอ่านมือ + รสที่ชิม แล้วเลือกอุปกรณ์ให้ 1 ตัว เริ่มชงต่อทันที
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
        <Btn onClick={onImport}>
          <span className="text-[13px]">[ IMPORT RECIPE CODE ]</span>
          <span className="mt-0.5 block text-[10px] normal-case tracking-normal text-[#00ff41]/50">
            วางโค้ดหรือลิงก์สูตรที่คนอื่นแชร์มา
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
  const [artOpen, setArtOpen] = useState(true);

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

  if (artOpen) {
    return (
      <div className="card-in">
        <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">
          NEW TASTE · STEP 1/2
        </div>
        <h2 className="glow mt-1 text-xl">เตรียมถ้วย cupping</h2>
        <CupArt onDone={() => setArtOpen(false)} />
        <div className="mt-4 flex flex-wrap gap-2">
          <Btn variant="primary" onClick={() => setArtOpen(false)}>
            ไปให้คะแนน →
          </Btn>
          <Btn onClick={onBack}>← กลับ</Btn>
        </div>
      </div>
    );
  }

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

      <TasteMeter scores={scores} />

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

type Step = "mode" | "source" | "prefs" | "equipment" | "oracle" | "result";

export function BrewFlow({
  initialProfile,
  profiles,
  initialBrewer = null,
  initialMode = null,
  initialPrefs,
  initialPouring = false,
  onHome,
}: {
  initialProfile: TasteProfile | null;
  profiles: TasteProfile[];
  initialBrewer?: Brewer | null;
  initialMode?: Level | null;
  initialPrefs?: Prefs;
  initialPouring?: boolean;
  onHome: () => void;
}) {
  // A profile means the cup was already tasted — either just now (TasteForm saves
  // and lands here) or picked from the list. In that case the "ใช้ผลชิมจากไหน?"
  // question is the same question twice, so it is skipped and the taste tone is
  // read from the profile instead of asking again.
  const basePrefs: Prefs =
    initialPrefs ?? { taste: tasteKeyOf(initialProfile) ?? "balanced", strength: "medium" };
  const [mode, setMode] = useState<Level | null>(initialMode);
  const [profile, setProfile] = useState<TasteProfile | null>(initialProfile);
  const [step, setStep] = useState<Step>(initialBrewer ? "result" : "mode");
  const [prefs, setPrefs] = useState<Prefs>(basePrefs);
  const [brewer, setBrewer] = useState<Brewer | null>(initialBrewer);
  const [pouring, setPouring] = useState(initialPouring);

  const reset = () => {
    setMode(null);
    setProfile(initialProfile);
    setPrefs(basePrefs);
    setBrewer(null);
    setStep("mode");
    setPouring(false);
  };

  if (pouring) {
    return (
      <BrewIntro
        onDone={() => {
          setPouring(false);
          setStep("result");
        }}
      />
    );
  }

  if (step === "mode") {
    return (
      <div className="card-in">
        <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">NEW BREW</div>
        <h2 className="glow text-xl">คุณคือสายไหน?</h2>
        <p className="mt-2 text-[12px] leading-5 text-[#00ff41]/55">
          ถามก่อนเพื่อปรับคำแนะนำให้เหมาะกับคุณ
        </p>
        {profile && (
          <p className="mt-2 rounded border border-[#00ff41]/20 px-2 py-1 text-[10px] text-[#00ff41]/60">
            ▸ ใช้ผลชิมที่ชิมไว้แล้ว: <span className="text-[#00ff41]">{profile.label}</span>
          </p>
        )}
        <div className="mt-5 flex flex-col gap-2">
          {(
            [
              [
                "beginner",
                "เพิ่งเริ่มทำกาแฟ (Beginner)",
                "อธิบายทีละขั้น ไม่ต้องตั้งค่าอะไร",
              ],
              [
                "pro",
                "ทำกาแฟมาก่อนแล้ว (Pro Brewer)",
                "ปรับ dose / ratio / temp ได้เอง",
              ],
              [
                "competition",
                "สายประกวด (Competition)",
                "pours ถี่ขึ้น หน้าต่างแคบลง — ต้องคอหงส์และมือนิ่ง",
              ],
            ] as const
          ).map(([id, title, note]) => {
            const on = mode === id;
            return (
              <Btn
                key={id}
                variant={on ? "primary" : "ghost"}
                onClick={() => {
                  // tap 1 = highlight, tap 2 (same card) = confirm and continue
                  if (on) {
                    // a profile already holds the tasting result → skip the
                    // "ใช้ผลชิมจากไหน?" question, it would ask the same thing twice
                    setStep(profile ? "prefs" : "source");
                  } else {
                    setMode(id);
                  }
                }}
              >
                {title}
                <span className="mt-0.5 block text-[10px] normal-case tracking-normal text-[#00ff41]/50">
                  {note}
                </span>
                {on && (
                  <span className="mt-1 block text-[10px] normal-case tracking-normal text-[#00ff41]">
                    ▸ แตะอีกครั้งเพื่อยืนยัน
                  </span>
                )}
              </Btn>
            );
          })}
        </div>
        <p className="mt-3 text-[10px] text-[#00ff41]/35">
          แตะครั้งแรก = เลือก (ไฮไลต์) · แตะครั้งที่สอง = ยืนยันไปต่อ
        </p>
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
                // the cup is already tasted — carry its tone into the prefs step
                setPrefs((prev) => ({ ...prev, taste: tasteKeyOf(p) ?? prev.taste }));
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
              setPrefs((prev) => ({ ...prev, taste: "balanced" }));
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
            <div className="flex items-start justify-between gap-2">
              <span>
                ใช้โปรไฟล์: <span className="text-[#00ff41]">{profile.label}</span>
                {profile.descriptors.length > 0 && (
                  <span className="text-[#00ff41]/45"> · {profile.descriptors.join(", ")}</span>
                )}
              </span>
              <button
                onClick={() => setStep("source")}
                className="shrink-0 rounded border border-[#00ff41]/25 px-1.5 py-0.5 text-[9px] text-[#00ff41]/50"
              >
                เปลี่ยนผลชิม
              </button>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2">
          <Btn onClick={() => setStep("equipment")}>
            <span className="text-[13px]">[ เลือกอุปกรณ์เอง ]</span>
            <span className="mt-0.5 block text-[10px] normal-case tracking-normal text-[#00ff41]/50">
              ดูรายการที่แนะนำทีละตัว · เทียบสเปกและเหตุผลเอง
            </span>
          </Btn>
          <Btn variant="primary" onClick={() => setStep("oracle")}>
            <span className="text-[13px]">[ ให้เทพพยากรณ์ทำนายให้ ]</span>
            <span className="mt-0.5 block text-[10px] normal-case tracking-normal text-[#00ff41]/50">
              อ่านมือ + โทนรสที่เลือก แล้วเลือกให้ 1 ตัว · เริ่มชงต่อทันที
            </span>
          </Btn>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Btn onClick={() => setStep(profile ? "mode" : "source")}>← ย้อนกลับ</Btn>
          <Btn onClick={onHome}>← กลับหน้าหลัก</Btn>
        </div>
      </div>
    );
  }

  if (step === "oracle") {
    return (
      <OraclePick
        profile={profile}
        initialSkill={skillFromMode(mode ?? "beginner")}
        initialTaste={prefs.taste}
        askSkill={false}
        onDone={(b) => {
          setBrewer(b);
          // same brewing page as the manual path: never jump straight to the recipe
          setPouring(true);
        }}
        onBack={() => setStep("prefs")}
        backLabel="← ย้อนกลับ"
        onBrowse={() => setStep("equipment")}
      />
    );
  }

  if (step === "equipment") {
    return (
      <EquipmentPick
        backLabel="← ย้อนกลับ"
        onBack={() => setStep("prefs")}
        onDone={(b) => {
          setBrewer(b);
          setPouring(true);
        }}
      />
    );
  }

  return (
    <Result
      mode={mode ?? "beginner"}
      onLevel={setMode}
      prefs={prefs}
      profile={profile}
      brewer={brewer}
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
  fromSec: number;
  toSec: number;
  fromT: string;
  toT: string;
  dur: number;
  label: string;
  g: number;
  pct: number;
  kind?: PlanKind;
  pourSec?: number; // actual pour time (human flow), excludes rest/drawdown
  restSec?: number; // rest inside the step window
  flowGps?: number | null; // calculated from water / pourSec
  flowDeclared?: boolean; // true เฉพาะ flow ที่สูตรระบุจริง (ไม่ใช่ค่าที่โค้ดเดา)
};

const rowFromNormalized = (s: NormalizedStep, waterG: number): TimelineRow => ({
  fromSec: s.startSec,
  toSec: s.endSec,
  fromT: clock(s.startSec),
  toT: clock(s.endSec),
  dur: s.durationSec,
  label: s.label,
  g: typeof s.waterG === "number" ? s.waterG : (s.addedG ?? 0),
  pct: waterG > 0 ? Math.round(((typeof s.waterG === "number" ? s.waterG : (s.addedG ?? 0)) / waterG) * 100) : 0,
  kind: s.kind as PlanKind | undefined,
  pourSec: s.pourDurationSec ?? 0,
  restSec: s.restDurationSec ?? 0,
  flowGps: s.flowRateGps ?? null,
  flowDeclared: s.flowDeclared ?? false,
});

function buildTimeline(r: Recipe, config?: Partial<BrewValidationConfig>): TimelineRow[] {
  return validatePercolationRecipe(r, "percolation", config).steps.map((s) => rowFromNormalized(s, r.waterG));
}

// Method-specific timeline for every non-percolation device. Uses plan.steps so
// immersion / pressure / radial methods no longer borrow a drip timeline.
function buildPlanTimeline(plan: MethodPlan, waterG: number, config?: Partial<BrewValidationConfig>): TimelineRow[] {
  const steps = plan.steps ?? [];
  if (steps.length === 0) return [];
  const normalized = validatePlanSteps(
    steps as PlanStepLike[],
    waterG,
    plan.variant ? "pressure" : undefined,
    config
  );
  return normalized.steps.map((s) => rowFromNormalized(s, waterG));
}

const SHOW_CHAMPION_REF = false;

// Champion reference numbers (numbers only — the app does not name who brewed it).
function ChampionRefBlock({ brewerId }: { brewerId: string | null }) {
  const ref = useMemo(() => championRef(brewerId), [brewerId]);
  if (!ref) return null;

  return (
    <div className="mt-3 rounded border border-[#00ff41]/15 p-3 text-[11px] leading-5">
      <div className="flex items-center justify-between">
        <span className="text-[#00ff41]/50">CHAMPION REF</span>
        <span className="text-[9px] text-[#00ff41]/30">{ref.source}</span>
      </div>
      <p className="mt-1 text-[#00ff41]/70">
        {ref.doseG != null ? `${ref.doseG} g` : "—"} · {ref.waterG != null ? `${ref.waterG} g` : "—"} ·{" "}
        {ref.tempC != null ? `${ref.tempC} °C` : "—"} · {ref.pours.length} pours · จบ{" "}
        {clockShort(ref.totalSec)}
      </p>
      <div className="mt-1 space-y-0.5 text-[10px] text-[#00ff41]/45">
        {ref.pours.map((p, i) => (
          <div key={`${p.at}-${i}`}>
            {p.at} → {p.toG} g{p.valve ? ` · valve ${p.valve}` : ""}
          </div>
        ))}
      </div>
      <p className="mt-1 text-[9px] text-[#00ff41]/30">
        ตัวเลขอ้างอิงจากสูตรที่เผยแพร่ต่อสาธารณะ · ไม่ใช่สูตรหลักของแอป และทีมยังไม่ได้ชงทดสอบเอง
      </p>
    </div>
  );
}

function GrindCrossRef({ grind }: { grind: string }) {
  const um = grindMicrons(grind);
  const [pick, setPick] = useState<string>("c40");
  if (um == null) return null;
  const rows = crossRef(um);

  return (
    <div className="mt-3 rounded border border-[#7fd1ff]/25 bg-[#7fd1ff]/5 p-2 text-[10px]">
      <div className="flex items-center justify-between gap-2">
        <span className="tracking-[0.15em] text-[#7fd1ff]/80">GRIND · MICRON CROSS-REF</span>
        <span className="font-mono text-[#7fd1ff]">
          {um} µm · {grind}
        </span>
      </div>

      <div className="mt-1.5 space-y-0.5">
        {rows.map(({ grinder, setting }) => {
          const active = grinder.id === pick;
          return (
            <button
              key={grinder.id}
              onClick={() => setPick(grinder.id)}
              title={`${grinder.band}${grinder.caveat ? ` · ${grinder.caveat}` : ""}`}
              className={`flex w-full items-baseline justify-between gap-2 rounded px-1 py-0.5 text-left transition-colors ${
                active
                  ? "bg-[#7fd1ff]/15 text-[#d8f0ff]"
                  : "text-[#7fd1ff]/45 hover:bg-[#7fd1ff]/10 hover:text-[#7fd1ff]/80"
              }`}
            >
              <span className="truncate">{grinder.name}</span>
              <span className="shrink-0 font-mono tabular-nums text-[#7fd1ff]">{setting}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-1.5 border-t border-[#7fd1ff]/15 pt-1 text-[9px] leading-4 text-[#7fd1ff]/55">
        {GRINDERS.find((g) => g.id === pick)?.band}
      </p>
      <p className="mt-0.5 text-[9px] leading-4 text-[#7fd1ff]/35">
        µm เป็นค่า nominal ของช่องบด ไม่ใช่ผลร่อน · C40 ≈ 30 µm/click · Sculptor 064S 235–1035 µm,
        078S 235–1235 µm · Mazzer Omega 33 µm/click, Omega X 11 µm/click · คลิก/เบอร์ของแต่ละเครื่องไม่เท่ากัน
        ให้เริ่มที่ค่านี้แล้วขยับ 1–2 สเตปตามรส
      </p>
    </div>
  );
}

function Result({
  mode,
  onLevel,
  prefs,
  profile,
  brewer,
  onRestart,
  onHome,
}: {
  mode: Level;
  onLevel: (l: Level) => void;
  prefs: Prefs;
  profile: TasteProfile | null;
  brewer: Brewer | null;
  onRestart: () => void;
  onHome: () => void;
}) {
  const [doseG, setDoseG] = useState<number | "">(20);
  const [ratio, setRatio] = useState<number | "">("");
  const [tempC, setTempC] = useState<number | "">("");
  const [draftDose, setDraftDose] = useState<number | "">(20);
  const [draftRatio, setDraftRatio] = useState<number | "">("");
  const [draftTemp, setDraftTemp] = useState<number | "">("");

  useEffect(() => {
    setDraftDose(doseG);
    setDraftRatio(ratio);
    setDraftTemp(tempC);
  }, [doseG, ratio, tempC, mode, brewer?.id]);

  const draftDirty = draftDose !== doseG || draftRatio !== ratio || draftTemp !== tempC;
  const applyDraft = () => {
    setDoseG(draftDose);
    setRatio(draftRatio);
    setTempC(draftTemp);
  };
  const resetDraft = () => {
    setDraftDose(doseG);
    setDraftRatio(ratio);
    setDraftTemp(tempC);
  };
  // 1.03b — flow criteria are adjustable, not a fixed 4–6 g/s rule.
  const [flowMin, setFlowMin] = useState(DEFAULT_BREW_VALIDATION_CONFIG.physicalFlowMinGps);
  const [flowMax, setFlowMax] = useState(DEFAULT_BREW_VALIDATION_CONFIG.physicalFlowMaxGps);
  const flowConfig = useMemo<Partial<BrewValidationConfig>>(
    () => ({ physicalFlowMinGps: flowMin, physicalFlowMaxGps: flowMax }),
    [flowMin, flowMax]
  );
  const [variant, setVariant] = useState<string | null>(null);
  const variants = useMemo(() => variantsOf(brewer), [brewer]);
  const activeVariant = variant ?? variants[0]?.id ?? null;
  const [timer, setTimer] = useState<{ ms: number; running: boolean; stoppedAt: number | null }>({
    ms: 0,
    running: false,
    stoppedAt: null,
  });
  // Bad-taste defects picked after tasting. `badTaste` is only the selection —
  // nothing touches the recipe until Parkee presses CONFIRM (`appliedTaste`).
  const [badTaste, setBadTaste] = useState<string[]>([]);
  const [appliedTaste, setAppliedTaste] = useState<string[]>([]);
  const tune = useMemo(() => tuneFrom(appliedTaste), [appliedTaste]);
  const preview = useMemo(() => tuneFrom(badTaste), [badTaste]);
  const onBadTaste = useCallback((ids: string[]) => {
    setBadTaste(ids);
    // clearing every chip means "no defect" → go back to the original recipe
    if (ids.length === 0) setAppliedTaste([]);
  }, []);
  const onTimerState = useCallback(
    (s: { ms: number; running: boolean; stoppedAt: number | null }) => setTimer(s),
    []
  );

  const baseRecipe = useMemo(
    () =>
      brew(
        profile,
        prefs,
        {
          doseG: typeof doseG === "number" ? doseG : undefined,
          ratio: typeof ratio === "number" ? ratio : undefined,
          tempC: typeof tempC === "number" ? tempC : undefined,
        },
        mode
      ),
    [profile, prefs, doseG, ratio, tempC, mode]
  );

  // Bad-taste dial-in: rebuild the same recipe with the sensory corrections
  // layered on top of the user's dose/ratio/temp, then fit it to the brewer.
  // Applied only after CONFIRM; `previewRecipe` is what the panel proposes.
  const withTune = useCallback(
    (t: Tuning) => {
      if (t.reasons.length === 0) return baseRecipe;
      const c = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
      return brew(
        profile,
        prefs,
        {
          doseG: baseRecipe.doseG,
          ratio: Math.round(c(baseRecipe.ratio + t.dRatio, 12, 19)),
          tempC: Math.round(c(baseRecipe.tempC + t.dTemp, 84, 96)),
          grindShift: t.dGrind,
          bloomExtraSec: t.dBloom,
        },
        mode
      );
    },
    [baseRecipe, profile, prefs, mode]
  );

  const tunedRecipe = useMemo(() => withTune(tune), [withTune, tune]);
  const previewRecipe = useMemo(() => withTune(preview), [withTune, preview]);

  // A 200–250 ml brewer must still work: scale the dose down instead of hiding
  // the device or printing a 320 g recipe that would overflow it.
  const fit = useMemo(() => fitToBrewer(tunedRecipe, brewer), [tunedRecipe, brewer]);
  const recipe = fit.recipe;

  // PRO ADJUST sliders work on a draft; nothing is recalculated until CONFIRM.
  // Empty draft = "follow the recipe", so the bar sits on the computed value.
  const sliderDose = typeof draftDose === "number" ? draftDose : baseRecipe.doseG;
  const sliderRatio = typeof draftRatio === "number" ? draftRatio : baseRecipe.ratio;
  const sliderTemp = typeof draftTemp === "number" ? draftTemp : baseRecipe.tempC;
  const draftWater = Math.round(sliderDose * sliderRatio);

  const plan = useMemo(
    () => methodPlan(brewer, recipe, activeVariant ?? undefined),
    [brewer, recipe, activeVariant]
  );
  const timeline = useMemo(
    () => (plan ? buildPlanTimeline(plan, recipe.waterG, flowConfig) : buildTimeline(recipe, flowConfig)),
    [plan, recipe, flowConfig]
  );
  const elapsedSec = timer.ms / 1000;
  const started = timer.running || timer.ms > 0;
  const doneSec = timeline[timeline.length - 1]?.toSec ?? 0;
  const overSec = started ? Math.max(0, elapsedSec - doneSec) : 0;
  const activeIndex = started
    ? timeline.findIndex((row, i) => {
        const last = i === timeline.length - 1;
        // Keep the final row active even when overtime, so the red bar stays on "จบกระบวนการ".
        return elapsedSec >= row.fromSec && (last ? true : elapsedSec < row.toSec);
      })
    : -1;
  const nextChangeSec = activeIndex >= 0 ? Math.max(0, timeline[activeIndex].toSec - elapsedSec) : null;
  const nextLabel =
    activeIndex >= 0 && activeIndex + 1 < timeline.length
      ? timeline[activeIndex + 1].label
      : activeIndex >= 0
        ? "DONE"
        : null;

  // POUR RATE (1.03b) — flow is derived from normalized steps (water / real pour seconds),
  // not imposed by a single 4–6 g/s band. The band remains display metadata for legacy notes.
  const rate = POUR_RATE[mode];
  const rateMid = pourRateMid(mode);

  // Validation runs before the recipe is shown as brew-ready (AI never overrides this).
  const validation = useMemo(
    () =>
      plan
        ? validatePlanSteps(
            plan.steps as PlanStepLike[],
            recipe.waterG,
            brewer?.method ?? (plan.variant ? "pressure" : undefined),
            flowConfig
          )
        : validatePercolationRecipe(recipe, brewer?.method ?? "percolation", flowConfig),
    [plan, recipe, brewer, flowConfig]
  );
  const validationInvalid = validation.status === "INVALID";

  const addedOf = useCallback(
    (i: number) => {
      const row = timeline[i];
      if (!row) return 0;
      const prev = i > 0 ? timeline[i - 1].g : 0;
      return Math.max(0, row.g - prev);
    },
    [timeline]
  );

  // Pour time comes from the normalized/validated step (water / human-flow duration).
  const pourSecOf = useCallback(
    (i: number) => {
      const row = timeline[i];
      if (!row) return 0;
      if (typeof row.pourSec === "number") return row.pourSec;
      return recommendPourDurationSec(addedOf(i), row.label === "BLOOM" ? "bloom" : "pour");
    },
    [timeline, addedOf]
  );

  // REST — ส่วนที่เหลือของหน้าต่าง step หลังหยุดเท (ไม่ใช่ drain, ไม่ทำนายฟิสิกส์)
  const agitation = useMemo(() => agitationOf(brewer?.id ?? ""), [brewer]);
  const restOf = useCallback(
    (row: TimelineRow, i: number): number | null => {
      // Immersion / pressure steps are wait · stir · press — they have no pour/rest split.
      if (row.kind && row.kind !== "pour" && row.kind !== "done") return null;
      const isLast = i === timeline.length - 1;
      if (isLast) return row.dur;
      if (typeof row.restSec === "number") return Math.max(0, row.restSec);
      return Math.max(0, row.dur - pourSecOf(i));
    },
    [timeline, pourSecOf]
  );

  let deliveryInSec: number | null = null;
  let deliveryTotalSec: number | null = null;
  let readyInSec: number | null = null;
  let flowText: string | null = null;
  let paceNote: string | null = null;
  let nextPourInSec: number | null = null;
  let nextPourLabel: string | null = null;
  let nextPourAt: string | null = null;
  let nextPourG: number | null = null;
  let nextPourWater: number | null = null;
  let nextPourPct: number | null = null;
  let nextPourSecMin: number | null = null;
  let nextPourSecMax: number | null = null;
  let nextPourDeliverySec: number | null = null;
  // pace map — บอกครบทุกครั้ง: สูงหัวกา + เร็ววน ตามอัตราเทของขั้น · แรงวนตามอัตราเท/sensory
  // CENTER ใส่เฉพาะเมื่อสูตรจงใจลด turbulence (ฝืด/โคลน, ฝาด → sensory สั่งลดการวน)
  const reduceSwirl = shouldReduceSwirl(appliedTaste);
  const paceOf = (row: TimelineRow): string | null =>
    paceNoteOf(
      pourTechniqueOf(
        { flowRateGps: row.flowGps },
        { reduceSwirl, noCenter: agitation?.pace?.noCenter ?? false },
        validation.config
      )
    )?.text ?? null;

  if (started && activeIndex >= 0) {
    const row = timeline[activeIndex];
    const isLast = activeIndex === timeline.length - 1;
    // DELIVERY = เวลาเทน้ำเข้า (water-in). ตัวตั้งคือมือ + Stagg Pro → ใช้ pourSec ที่ตรวจแล้ว.
    const pourSec = pourSecOf(activeIndex);
    const pourEnd = row.fromSec + pourSec;
    if (addedOf(activeIndex) > 0 && elapsedSec < pourEnd) {
      // กำลังเทน้ำเข้า (water-in)
      deliveryInSec = Math.max(0, pourEnd - elapsedSec);
      deliveryTotalSec = pourSec;
    } else if (
      addedOf(activeIndex) > 0 &&
      !isLast &&
      elapsedSec >= pourEnd &&
      elapsedSec < row.toSec
    ) {
      // เทน้ำครบแล้ว แต่ STEP ยังไม่จบ 100% → นับ WAIT IN จนกว่าจะจบสเตป
      readyInSec = Math.max(0, row.toSec - elapsedSec);
    }
    // อัตราเทจริงของ step นี้ (น้ำ ÷ เวลาเท) แทนการยึดแบนด์คงที่
    if (addedOf(activeIndex) > 0) {
      if (row.flowGps != null) flowText = `${row.flowGps.toFixed(2)} g/s`;
      paceNote = paceOf(row);
    }
  }
  if (started) {
    const nextPourIdx = timeline.findIndex(
      (r, idx) => addedOf(idx) > 0 && r.fromSec > elapsedSec
    );
    if (nextPourIdx >= 0) {
      nextPourInSec = Math.max(0, timeline[nextPourIdx].fromSec - elapsedSec);
      nextPourLabel = timeline[nextPourIdx].label;
      nextPourAt = timeline[nextPourIdx].fromT;
      nextPourG = addedOf(nextPourIdx);
      nextPourWater = timeline[nextPourIdx].g;
      nextPourPct = timeline[nextPourIdx].pct;
      // 1.03b: pour range from the validated split (single human-flow estimate,
      // shown as a narrow ±1s practical window), not from a fixed g/s band.
      const np = timeline[nextPourIdx];
      const basePour = np.pourSec ?? recommendPourDurationSec(nextPourG, np.label === "BLOOM" ? "bloom" : "pour");
      nextPourSecMin = Math.max(1, basePour - 1);
      nextPourSecMax = basePour + 1;
      nextPourDeliverySec = basePour; // เวลาเทน้ำเข้า (water-in) ของขั้นถัดไป
      if (!paceNote) paceNote = paceOf(np);
    }
  }

  // The step that owns the clock right now (before START it is step 0 at 00:00),
  // so the timer can say: STEP this · เท +X ml · at mm:ss.
  const clockIdx = Math.min(Math.max(0, started ? activeIndex : 0), Math.max(0, timeline.length - 1));
  const curRow = timeline[clockIdx];
  const curLabel = curRow?.label ?? null;
  const curMl = curRow ? addedOf(clockIdx) : null;
  const curWater = curRow?.g ?? null;
  const curFrom = curRow?.fromT ?? null;
  const curTo = curRow?.toT ?? null;
  const curRemainSec = curRow ? Math.max(0, curRow.toSec - elapsedSec) : null;
  const curDurSec = curRow?.dur ?? null;
  const nextInTotalSec = activeIndex >= 0 ? timeline[activeIndex].dur : null;
  const curPours = activeIndex >= 0 && addedOf(activeIndex) > 0;
  const finished =
    timer.stoppedAt !== null ||
    (activeIndex >= 0 && activeIndex === timeline.length - 1 && elapsedSec >= doneSec);

  // Bad-taste panel state: preview until CONFIRM, then the applied recipe.
  const pendingTaste = badTaste.join("|") !== appliedTaste.join("|");
  const previewMode = pendingTaste && badTaste.length > 0;
  const showDialIn = badTaste.length > 0 || appliedTaste.length > 0;
  const shownRecipe = previewMode ? previewRecipe : recipe;
  const shownReasons = previewMode ? preview.reasons : tune.reasons;
  const confirmTaste = () => setAppliedTaste(badTaste);
  const clearTaste = () => {
    setBadTaste([]);
    setAppliedTaste([]);
  };

  const shareToken = useMemo(
    () =>
      encodeShare({
        profile,
        prefs,
        mode,
        overrides: {
          doseG: typeof doseG === "number" ? doseG : undefined,
          ratio: typeof ratio === "number" ? ratio : undefined,
          tempC: typeof tempC === "number" ? tempC : undefined,
        },
      }),
    [profile, prefs, mode, doseG, ratio, tempC]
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

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[9px] tracking-[0.2em] text-[#00ff41]/35">ระดับสูตร</span>
        {(["beginner", "pro", "competition"] as const).map((lv) => (
          <button
            key={lv}
            onClick={() => onLevel(lv)}
            className={`rounded border px-2 py-0.5 text-[9px] tracking-[0.15em] transition-colors ${
              mode === lv
                ? "border-[#00ff41]/70 bg-[#00ff41]/15 text-[#00ff41]"
                : "border-[#00ff41]/20 text-[#00ff41]/40 hover:border-[#00ff41]/50"
            }`}
          >
            {lv === "beginner" ? "BEGINNER" : lv === "pro" ? "PRO" : "COMPETITION"}
          </button>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        <Tag>{mode === "pro" ? "PRO" : mode === "competition" ? "COMPETITION" : "BEGINNER"}</Tag>
        <Tag accent>
          {prefs.taste === "sweet" ? "SWEET" : prefs.taste === "sour" ? "SOUR" : "BALANCED"}
        </Tag>
        <Tag>{prefs.strength.toUpperCase()}</Tag>
        {brewer && <Tag accent>BREWER: {brewer.short}</Tag>}
        {profile?.descriptors.map((d) => (
          <Tag key={d}>{d}</Tag>
        ))}
      </div>

      {brewer && (
        <div className="mt-3 rounded border border-[#7fd1ff]/25 bg-[#7fd1ff]/5 p-2 text-[10px]">
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="text-[#7fd1ff]/70">
              {brewer.name} · {brewer.cls} · {brewer.method}
            </span>
            <span className="text-[#7fd1ff]/45">กระดาษ {brewer.paper}</span>
          </div>
          {brewer.method !== "percolation" ? (
            <>
              <ul className="mt-1 space-y-0.5 text-[#7fd1ff]/80">
                {methodSteps(brewer).map((s) => (
                  <li key={s}>· {s}</li>
                ))}
              </ul>
              <p
                className={`mt-1 text-[9px] leading-4 ${
                  plan ? "text-[#00ff41]/70" : "text-[#ffd23f]/70"
                }`}
              >
                {plan ? plan.note : `⚠ timeline ด้านล่างเป็นสูตร percolation (V60) — ใช้กับ ${brewer.short} ให้ยึดขั้นตอน METHOD นี้แทน`}
              </p>
            </>
          ) : (
            <p className="mt-1 text-[9px] leading-4 text-[#7fd1ff]/50">
              {brewer.watchOut}
            </p>
          )}
        </div>
      )}

      <div
        className={`mt-3 rounded border p-2 text-[10px] ${
          validation.status === "VALID"
            ? "border-[#00ff41]/40 bg-[#00ff41]/5 text-[#00ff41]/80"
            : validation.status === "REVIEW"
              ? "border-[#ffd23f]/50 bg-[#ffd23f]/5 text-[#ffd23f]/85"
              : "border-[#ff6b6b]/50 bg-[#ff6b6b]/5 text-[#ff6b6b]/90"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-1">
          <span className="tracking-[0.15em]">
            BREW VALIDATION · {validation.status}
            {validationInvalid ? " (ห้ามเสนอเป็นสูตรยืนยัน)" : ""}
          </span>
          <span className="opacity-60">
            water {Math.round(validation.totalWaterG)}/{Math.round(validation.targetWaterG)} g · {validation.profile} · clamp{" "}
            {validation.config.physicalFlowMinGps}–{validation.config.physicalFlowMaxGps} g/s
          </span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[9px] text-[#7fd1ff]/70">
          <span>FLOW LIMIT (ปรับได้):</span>
          <input
            type="number"
            step="0.5"
            min="0.5"
            value={flowMin}
            onChange={(e) => setFlowMin(Number(e.target.value) || 0.5)}
            className="w-14 rounded border border-[#7fd1ff]/25 bg-black/40 px-1 py-0.5 text-right text-[#7fd1ff]"
          />
          <span>–</span>
          <input
            type="number"
            step="0.5"
            min="1"
            value={flowMax}
            onChange={(e) => setFlowMax(Number(e.target.value) || 1)}
            className="w-14 rounded border border-[#7fd1ff]/25 bg-black/40 px-1 py-0.5 text-right text-[#7fd1ff]"
          />
          <span>g/s · สูตรระบุเองได้ (deliverySec / flowGps) จะถูกใช้ตรง ๆ</span>
        </div>
        {validation.reasons.length > 0 && (
          <ul className="mt-1 space-y-0.5">
            {validation.reasons.slice(0, 6).map((r, i) => (
              <li key={`${r.code}-${i}`}>· [{r.level}] {r.message}</li>
            ))}
            {validation.reasons.length > 6 && <li>· …อีก {validation.reasons.length - 6} รายการ</li>}
          </ul>
        )}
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
        <Readout label="BLOOM" value={plan?.bloom ?? recipe.bloom} />
        <Readout label="TOTAL" value={plan?.total ?? recipe.total} />
      </div>

      <GrindCrossRef grind={recipe.grind} />

      {fit.note && (
        <p className="mt-2 rounded border border-[#ffd23f]/40 bg-[#ffd23f]/5 px-2 py-1.5 text-[10px] text-[#ffd23f]/80">
          ⚠ {fit.note}
        </p>
      )}

      {variants.length > 0 && (
        <div className="mt-3">
          <div className="text-[9px] tracking-[0.2em] text-[#00ff41]/40">เลือกสูตรย่อย</div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {variants.map((v) => (
              <button
                key={v.id}
                onClick={() => setVariant(v.id)}
                className={`rounded border px-2 py-0.5 text-[9px] tracking-[0.12em] transition-colors ${
                  activeVariant === v.id
                    ? "border-[#00ff41]/70 bg-[#00ff41]/15 text-[#00ff41]"
                    : "border-[#00ff41]/20 text-[#00ff41]/40 hover:border-[#00ff41]/50"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
          <p className="mt-1 text-[10px] leading-4 text-[#00ff41]/45">
            {variants.find((v) => v.id === activeVariant)?.note}
          </p>
        </div>
      )}

      {agitation && (
        <div className="mt-3 rounded border border-[#c9a6ff]/30 bg-[#c9a6ff]/5 p-2 text-[10px]">
          <div className="tracking-[0.15em] text-[#c9a6ff]/60">
            AGITATION — คุมแค่ 1 อย่าง
          </div>
          <div className="mt-0.5 text-[12px] text-[#c9a6ff]">▸ {agitation.lever}</div>
          <div className="mt-1 leading-4 text-[#c9a6ff]/80">{agitation.how}</div>
          <div className="mt-1 leading-4 text-[#c9a6ff]/55">{agitation.why}</div>
          <div className="mt-1 leading-4 text-[#c9a6ff]/40">{agitation.ifChanged}</div>
        </div>
      )}

      <div className="mt-4 text-[12px]">
        <div className="text-[10px] tracking-[0.2em] text-[#00ff41]/50">POUR TIMELINE</div>
        <table className="mt-2 w-full table-fixed border-collapse text-[11px]">
          <thead>
            <tr className="text-[9px] tracking-wider text-[#00ff41]/40">
              <th className="w-[22%] pb-1 text-left font-normal">STEP</th>
              <th className="w-[15%] pb-1 text-left font-normal">TIME</th>
              <th className="w-[15%] pb-1 text-right font-normal">เทน้ำ</th>
              <th className="w-[11%] pb-1 text-right font-normal">DELIVERY</th>
              <th className="w-[10%] pb-1 text-right font-normal">REST</th>
              <th className="w-[14%] pb-1 text-right font-normal">WATER</th>
              <th className="w-[13%] pb-1 text-right font-normal">IN</th>
            </tr>
          </thead>
          <tbody>
            {timeline.map((row, i) => {
              const isDone = row.label === "จบกระบวนการ";
              const isBloom = row.label === "BLOOM";
              const rest = restOf(row, i);
              const active = started && activeIndex === i;
              const past = started && activeIndex > i;
              // Tailwind needs literal class names — never build them from a variable.
              const p = isDone
                ? {
                    bg: "bg-[#ff6b6b]",
                    bgSoft: "bg-[#ff6b6b]/40",
                    bgRow: "bg-[#ff6b6b]/15",
                    bgPast: "bg-[#ff6b6b]/8",
                    border: "border-[#ff6b6b]/60",
                    text: "text-[#ff6b6b]",
                    dim: "text-[#ff6b6b]/70",
                    glow: "shadow-[0_0_6px_#ff6b6b]",
                  }
                : isBloom
                  ? {
                      bg: "bg-[#ffd23f]",
                      bgSoft: "bg-[#ffd23f]/40",
                      bgRow: "bg-[#ffd23f]/15",
                      bgPast: "bg-[#ffd23f]/8",
                      border: "border-[#ffd23f]/60",
                      text: "text-[#ffd23f]",
                      dim: "text-[#ffd23f]/70",
                      glow: "shadow-[0_0_6px_#ffd23f]",
                    }
                  : {
                      bg: "bg-[#00ff41]",
                      bgSoft: "bg-[#00ff41]/40",
                      bgRow: "bg-[#00ff41]/15",
                      bgPast: "bg-[#00ff41]/8",
                      border: "border-[#00ff41]/60",
                      text: "text-[#00ff41]",
                      dim: "text-[#00ff41]/70",
                      glow: "shadow-[0_0_6px_#00ff41]",
                    };
              const lit = active || past;
              return (
                <tr
                  key={row.label}
                  className={`border-t transition-all duration-1000 ease-in-out ${
                    active ? p.border : "border-[#00ff41]/12"
                  } ${active ? p.bgRow : past ? p.bgPast : ""}`}
                >
                  <td className="py-1.5 pr-1 text-[11px]">
                    <span
                      className={`mr-1 inline-block h-1.5 w-1.5 rounded-full align-middle transition-all duration-1000 ${
                        active
                          ? `${p.bg} ${p.glow}`
                          : past
                            ? p.bgSoft
                            : "bg-[#00ff41]/20"
                      }`}
                    />
                    <span className={lit ? p.text : "text-[#00ff41]"}>{row.label}</span>
                    {active && <span className={`ml-1 text-[8px] ${p.dim}`}>◀ NOW</span>}
                  </td>
                  <td className={`whitespace-nowrap py-1.5 text-[10px] transition-colors duration-1000 ${lit ? p.dim : "text-[#00ff41]/55"}`}>
                    <span className="block text-[11px] leading-4">{row.fromT}</span>
                    <span className="block text-[8px] leading-3 opacity-60">→ {row.toT}</span>
                  </td>
                  <td className={`py-1.5 text-right transition-colors duration-1000 ${lit ? p.text : "text-[#7fd1ff]"}`}>
                    {addedOf(i) > 0 ? (
                      <>
                        <span className="block font-mono text-[12px] leading-4">
                          +{addedOf(i)} ml
                        </span>
                        <span className="block text-[8px] leading-3 opacity-55">เติมในสเตปนี้</span>
                      </>
                    ) : (
                      <span className="text-[10px] text-[#7fd1ff]/30">—</span>
                    )}
                  </td>
                  <td className={`py-1.5 text-right transition-colors duration-1000 ${lit ? p.dim : "text-[#7fd1ff]/80"}`}>
                    {addedOf(i) > 0 ? (
                      <>
                        <span className="block text-[10px]">{pourSecOf(i)}s</span>
                        <span className="block text-[8px] text-[#7fd1ff]/55">
                          {formatFlowRate(row.flowGps)}
                        </span>
                      </>
                    ) : (
                      <span className="text-[10px] text-[#7fd1ff]/30">—</span>
                    )}
                  </td>
                  <td className={`py-1.5 text-right text-[10px] transition-colors duration-1000 ${lit ? p.dim : "text-[#7fd1ff]/60"}`}>
                    {rest != null ? `~${rest}s` : <span className="text-[#7fd1ff]/30">—</span>}
                  </td>
                  <td className={`py-1.5 text-right text-[11px] transition-colors duration-1000 ${lit ? p.text : "text-[#00ff41]/80"}`}>
                    {row.g > 0 ? `${row.g} ml` : "—"}
                  </td>
                  <td className={`py-1.5 text-right text-[11px] transition-colors duration-1000 ${lit ? p.text : "text-[#00ff41]"}`}>
                    {row.g > 0 ? `${row.pct}%` : ""}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-2 text-[10px] text-[#00ff41]/35">
          เหลือง = BLOOM · เขียว = เท · แดง = จบ · ไฮไลต์ตามเวลาจับจริง (transition 1s)
          <br />
          TIME = เวลานับจาก 00:00 (เริ่มสเตป → จบสเตป)
          <br />
          เทน้ำ = ml ที่ต้องเติมในสเตปนั้น · WATER = น้ำสะสม · IN = % ของน้ำทั้งหมด
          <br />
          DELIVERY = เวลาเทน้ำเข้า (water-in) · ตัวตั้งคือมือ + Stagg Pro · อัตรา = น้ำ ÷ เวลาเท
          <br />
          REST = เวลาที่เหลือในหน้าต่าง step หลังหยุดเท (ไม่ใช่ drain, ไม่ได้ทำนายฟิสิกส์)
          <br />
          ขั้นที่ไม่มี DELIVERY/REST = แช่ · คน · กด ตามวิธีสกัดของอุปกรณ์นั้น
        </p>
      </div>

      <BrewTimer
        brewerId={brewer?.id}
        brewerName={brewer?.name}
        profileLabel={profile?.label}
        onState={onTimerState}
        nextLabel={started && activeIndex >= 0 ? nextLabel : null}
        nextInSec={started && activeIndex >= 0 ? nextChangeSec : null}
        readyInSec={started ? readyInSec : null}
        deliveryInSec={started ? deliveryInSec : null}
        flowText={started ? flowText : null}
        paceNote={started ? paceNote : null}
        nextPourLabel={started ? nextPourLabel : null}
        nextPourAt={started ? nextPourAt : null}
        nextPourInSec={started ? nextPourInSec : null}
        nextPourG={started ? nextPourG : null}
        nextPourWater={started ? nextPourWater : null}
        nextPourPct={started ? nextPourPct : null}
        nextPourSecMin={started ? nextPourSecMin : null}
        nextPourSecMax={started ? nextPourSecMax : null}
        nextPourDeliverySec={started ? nextPourDeliverySec : null}
        overSec={overSec}
        badTaste={badTaste}
        onBadTaste={onBadTaste}
        curLabel={curLabel}
        curMl={curMl}
        curWater={curWater}
        curFrom={curFrom}
        curTo={curTo}
        curRemainSec={started ? curRemainSec : null}
        curDurSec={curDurSec}
        deliveryTotalSec={started ? deliveryTotalSec : null}
        nextInTotalSec={started ? nextInTotalSec : null}
        curPours={curPours}
        finished={finished}
        totalWater={recipe.waterG}
      />

      {showDialIn && (
        <div
          className={`mt-3 rounded border p-2 text-[10px] ${
            previewMode
              ? "border-[#ffd23f]/50 bg-[#ffd23f]/5"
              : "border-[#ff9f43]/45 bg-[#ff9f43]/5"
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`tracking-[0.15em] ${
                previewMode ? "text-[#ffd23f]" : "text-[#ff9f43]"
              }`}
            >
              {previewMode ? "AUTO DIAL-IN · เสนอสูตรใหม่ (ยังไม่ใช้)" : "AUTO DIAL-IN · ใช้สูตรใหม่แล้ว"}
            </span>
            <button
              onClick={clearTaste}
              className="rounded border border-[#ff9f43]/40 px-1.5 py-0.5 text-[9px] tracking-[0.12em] text-[#ff9f43]/80"
            >
              ↺ ล้าง
            </button>
          </div>
          <div
            className={`mt-1.5 grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono text-[10px] ${
              previewMode ? "text-[#ffd23f]/90" : "text-[#ff9f43]/90"
            }`}
          >
            <span>
              TEMP {baseRecipe.tempC} → <b>{shownRecipe.tempC} °C</b>
            </span>
            <span>
              RATIO 1:{baseRecipe.ratio} → <b>1:{shownRecipe.ratio}</b>
            </span>
            <span>
              GRIND {baseRecipe.grind} → <b>{shownRecipe.grind}</b>
            </span>
            <span>
              BLOOM {baseRecipe.bloom} → <b>{shownRecipe.bloom}</b>
            </span>
          </div>
          <ul className={`mt-1.5 space-y-0.5 ${previewMode ? "text-[#ffd23f]/80" : "text-[#ff9f43]/80"}`}>
            {shownReasons.map((r) => (
              <li key={r.id}>
                · {r.th} <span className="opacity-60">({r.en})</span> → {r.fix}
              </li>
            ))}
          </ul>

          {previewMode ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                onClick={confirmTaste}
                className="rounded border border-[#ffd23f] bg-[#ffd23f]/20 px-2.5 py-1 text-[10px] tracking-[0.12em] text-[#ffd23f]"
              >
                ✓ CONFIRM · ใช้สูตรนี้
              </button>
              <button
                onClick={() => setBadTaste(appliedTaste)}
                className="rounded border border-[#00ff41]/30 px-2 py-1 text-[10px] tracking-[0.1em] text-[#00ff41]/60"
              >
                ยกเลิก
              </button>
            </div>
          ) : (
            <p className="mt-1 text-[9px] leading-4 text-[#ff9f43]/50">
              สูตรที่ใช้อยู่คือสูตรที่ปรับแล้ว · ตาราง timeline และ timer ด้านบนอัปเดตตามแล้ว · เลือก/แก้
              bad taste เพิ่มแล้วกด CONFIRM อีกครั้งได้
            </p>
          )}
        </div>
      )}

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
        <p className="text-[#00ff41]/90">
          หวาน → {dialInSweet(brewer) ?? recipe.dialIn.sweet}
        </p>
      </div>

      {SHOW_CHAMPION_REF && <ChampionRefBlock brewerId={brewer?.id ?? null} />}

      {mode === "beginner" && (
        <div className="mt-3 rounded border border-[#00ff41]/20 p-3 text-[11px] leading-5 text-[#00ff41]/60">
          <span className="text-[#00ff41]">BEGINNER TIPS</span>
          <br />1. ตวงกาแฟ 20 g บดให้ละเอียดตามที่บอก
          <br />2. ใส่น้ำ 50 g รอ 40 วิ (bloom)
          <br />3. เทตาม timeline ให้ครบ แล้วรอจนน้ำหยุด
        </div>
      )}

      {(mode === "pro" || mode === "competition") && (
        <div className="mt-3 rounded border border-[#00ff41]/20 p-3">
          <Label>PRO ADJUST</Label>
          <div className="mt-2 space-y-1">
            <Slider
              label="DOSE"
              value={sliderDose}
              min={15}
              max={25}
              format={(v) => `${v} g`}
              baseline={baseRecipe.doseG}
              onChange={setDraftDose}
            />
            <Slider
              label="RATIO"
              value={sliderRatio}
              min={12}
              max={19}
              format={(v) => `1:${v}`}
              baseline={baseRecipe.ratio}
              onChange={setDraftRatio}
            />
            <Slider
              label="TEMP"
              value={sliderTemp}
              min={80}
              max={98}
              format={(v) => `${v} °C`}
              baseline={baseRecipe.tempC}
              onChange={setDraftTemp}
            />
          </div>

          <div className="mt-3 flex items-center justify-between rounded border border-[#00ff41]/15 bg-[#00ff41]/5 px-2 py-1.5 text-[10px]">
            <span className="text-[#00ff41]/45">น้ำในสูตร (ร่าง)</span>
            <span className={draftDirty ? "text-[#ffd23f]" : "text-[#00ff41]/85"}>
              ≈ {draftWater} g
              {draftDirty && <span className="ml-1 text-[9px] text-[#ffd23f]/70">· ยังไม่ยืนยัน</span>}
            </span>
          </div>

          <div className="mt-2 flex items-center gap-2">
            <button
              type="button"
              onClick={applyDraft}
              disabled={!draftDirty}
              className={`rounded border px-2 py-1 text-[10px] tracking-[0.15em] transition-colors ${
                draftDirty
                  ? "border-[#00ff41]/70 bg-[#00ff41]/15 text-[#00ff41] hover:bg-[#00ff41]/25"
                  : "cursor-not-allowed border-[#00ff41]/15 text-[#00ff41]/30"
              }`}
            >
              [ CONFIRM ]
            </button>
            <button
              type="button"
              onClick={resetDraft}
              disabled={!draftDirty}
              className={`rounded border px-2 py-1 text-[10px] tracking-[0.15em] transition-colors ${
                draftDirty
                  ? "border-[#ffd23f]/50 text-[#ffd23f]/80 hover:bg-[#ffd23f]/10"
                  : "cursor-not-allowed border-[#00ff41]/15 text-[#00ff41]/30"
              }`}
            >
              [ RESET ]
            </button>
            {draftDirty && <span className="text-[9px] text-[#ffd23f]/70">draft changed</span>}
          </div>
          <p className="mt-2 text-[10px] leading-4 text-[#00ff41]/40">
            ลากแถบแล้วกด CONFIRM · สูตร timeline และ timer จะคำนวณใหม่ตามค่าที่เลือก
            <br />
            ตัวเลขเป็น TEAM DEFAULT — ปรับตามถ้วยจริงได้เลย
          </p>
        </div>
      )}

      {mode === "competition" && (
        <div className="mt-3 rounded border border-[#ffd23f]/25 p-3 text-[11px] leading-5 text-[#ffd23f]/80">
          <span className="text-[#ffd23f]">COMPETITION</span>
          <br />· pours ถี่ขึ้นทุก ~20 วิ หน้าต่างรวมแคบลง — พลาดแล้วแก้ไม่ทัน
          <br />· ต้องมีคอหงส์ และชั่งน้ำให้ตรง {recipe.waterG} g
          <br />· ชงซ้ำ 2–3 รอบก่อนตัดสิน — ตัวเลขชุดนี้เป็นค่ากลางของทีม ยังรอพี่เคาะ
        </div>
      )}

      <ShareBlock token={shareToken} />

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

function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  format,
  baseline,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  format: (v: number) => string;
  /** value the current recipe already uses — shown when the draft moved away */
  baseline?: number;
  onChange: (v: number) => void;
}) {
  const moved = baseline !== undefined && baseline !== value;
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-[10px] tracking-[0.15em] text-[#00ff41]/45">{label}</span>
        <span className={`text-[12px] ${moved ? "text-[#ffd23f]" : "text-[#00ff41]"}`}>
          {format(value)}
          {moved && baseline !== undefined && (
            <span className="ml-1 text-[9px] text-[#00ff41]/35">เดิม {format(baseline)}</span>
          )}
        </span>
      </span>
      <input
        type="range"
        value={value}
        min={min}
        max={max}
        step={step}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1 h-6 w-full cursor-pointer accent-[#00ff41]"
      />
      <span className="flex justify-between text-[9px] text-[#00ff41]/25">
        <span>{format(min)}</span>
        <span>{format(max)}</span>
      </span>
    </label>
  );
}
