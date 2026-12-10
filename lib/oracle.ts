// THE ORACLE — ระบบเทพพยากรณ์
// Picks exactly ONE device. A deterministic rule table over the team rubric in
// brewers.ts — NOT a prediction model, and nothing here has been measured on a
// real cup. Every line the Oracle prints traces back to a rubric number or a
// stated TEAM DEFAULT.

import type { Level, TasteProfile } from "./foundation";
import {
  cupsToMl,
  suggestBrewers,
  tasteFitOf,
  type Brewer,
  type Slot,
  type Suggestion,
  type TasteKey,
} from "./brewers";

export type SkillLevel = 1 | 2 | 3 | 4 | 5;

export const SKILLS: Record<SkillLevel, { label: string; th: string }> = {
  1: { label: "BEGINNER", th: "เพิ่งเริ่ม" },
  2: { label: "CASUAL", th: "ดื่มบ้าง" },
  3: { label: "HOME BREWER", th: "ต้มเองที่บ้าน" },
  4: { label: "ADVANCED", th: "คุมตัวแปรได้" },
  5: { label: "PRO", th: "มืออาชีพ" },
};

export type OracleRank = "NOVICE" | "CRAFTSMAN" | "MASTER";

export function rankOf(skill: SkillLevel): OracleRank {
  if (skill <= 2) return "NOVICE";
  if (skill <= 4) return "CRAFTSMAN";
  return "MASTER";
}

export const RANK: Record<OracleRank, { th: string; read: string; prophecy: string }> = {
  NOVICE: {
    th: "มือใหม่",
    read: "มือยังใหม่ — ต้องการอุปกรณ์ที่รับผิดพลาดแทนมือ",
    prophecy: "ยังไม่ต้องรู้ทุกอย่าง · แค่ถือให้ถูกตัว เดี๋ยวถ้วยจะสอนเอง",
  },
  CRAFTSMAN: {
    th: "มือกลาง",
    read: "มือเริ่มนิ่ง — ต้องการอุปกรณ์ที่ตอบมือ ไม่ใช่ตัวที่ยากที่สุด",
    prophecy: "มือคุณพอแล้ว · ที่เหลือคือเลือกตัวที่ไม่ขวางมือ",
  },
  MASTER: {
    th: "มืออาชีพ",
    read: "มือถึงแล้ว — ต้องการอุปกรณ์ที่ไม่จำกัดตัวแปร",
    prophecy: "คุณไม่ได้ต้องการตัวช่วย · คุณต้องการตัวที่ไม่ขัดมือ",
  },
};

export const TASTE_TH: Record<TasteKey, string> = {
  sweet: "หวาน/เนื้อแน่น",
  sour: "เปรี้ยว/หอม",
  balanced: "สมดุล",
};

export function skillFromMode(mode: Level): SkillLevel {
  if (mode === "beginner") return 1;
  if (mode === "competition") return 5;
  return 4;
}

export function modeFromSkill(skill: SkillLevel): Level {
  if (skill <= 2) return "beginner";
  if (skill >= 5) return "competition";
  return "pro";
}

const SOUR_WORDS = ["citrus", "berry", "fruity", "floral", "tea-like"];
const SWEET_WORDS = ["chocolate", "caramel", "nutty", "spice"];

/** Read the cup that was just tasted — scores + descriptors, never a guessed bean. */
export function tasteKeyOf(profile: TasteProfile | null): TasteKey | null {
  if (!profile) return null;
  const s = profile.scores;
  let sweet = s.sweetness + s.body;
  let sour = s.acidity + s.aroma;
  for (const d of profile.descriptors) {
    const k = d.toLowerCase();
    if (SOUR_WORDS.includes(k)) sour += 1;
    if (SWEET_WORDS.includes(k)) sweet += 1;
  }
  const diff = sweet - sour;
  if (diff >= 3) return "sweet";
  if (diff <= -3) return "sour";
  return "balanced";
}

// Which of the four rubric slots the Oracle reaches for, per skill level.
const SLOT_PRIORITY: Record<SkillLevel, Slot[]> = {
  1: ["MOST_FORGIVING", "BALANCED", "ALTERNATE_METHOD", "MAX_CONTROL"],
  2: ["MOST_FORGIVING", "BALANCED", "ALTERNATE_METHOD", "MAX_CONTROL"],
  3: ["BALANCED", "MOST_FORGIVING", "ALTERNATE_METHOD", "MAX_CONTROL"],
  4: ["BALANCED", "MAX_CONTROL", "ALTERNATE_METHOD", "MOST_FORGIVING"],
  5: ["MAX_CONTROL", "BALANCED", "ALTERNATE_METHOD", "MOST_FORGIVING"],
};

const SLOT_WHY: Record<Slot, string> = {
  MOST_FORGIVING: "ตัวที่ให้อภัยที่สุด — เทพลาดก็ยังได้ถ้วยที่ดื่มได้",
  BALANCED: "ความคุมมือพอดีกับมือตอนนี้ — ไม่ยากเกินและไม่ปล่อยเกิน",
  MAX_CONTROL: "คุมมือได้มากที่สุด — สำหรับคนที่อยากจับทุกตัวแปรเอง",
  ALTERNATE_METHOD: "วิธีสกัดคนละแบบ ที่เข้ากับรสที่เพิ่งชิม",
};

export type OracleCandidate = {
  brewer: Brewer;
  slot: Slot;
  matched: boolean;
  why: string[];
};

export type OracleRead = {
  skill: SkillLevel;
  rank: OracleRank;
  taste: TasteKey | null;
  need: number;
  cups: number;
  candidates: OracleCandidate[];
};

export function oraclePick(input: {
  skill: SkillLevel;
  taste?: TasteKey | null;
  cups?: 1 | 2 | 4 | 6;
}): OracleRead {
  const skill = input.skill;
  const taste = input.taste ?? null;
  const cups = input.cups ?? 2;
  const need = cupsToMl(cups);

  const res = suggestBrewers({
    control: skill,
    gooseneck: true,
    cups,
    taste: taste ?? "balanced",
  });

  const bySlot = new Map<Slot, Suggestion>();
  for (const p of res.picks) bySlot.set(p.slot, p);

  const ordered: Suggestion[] = [];
  for (const s of SLOT_PRIORITY[skill]) {
    const p = bySlot.get(s);
    if (p && !ordered.includes(p)) ordered.push(p);
  }
  for (const p of res.picks) if (!ordered.includes(p)) ordered.push(p);

  // The one thing the tasting adds: prefer a method that claims to match it,
  // but never at the cost of the slot order the skill level asks for.
  const matching = taste
    ? ordered.filter((p) => tasteFitOf(p.brewer.method, taste) === 2)
    : [];

  const finalOrder: Suggestion[] = [];
  for (const p of [...matching, ...ordered]) {
    if (!finalOrder.includes(p)) finalOrder.push(p);
  }

  const targetH = skill * 2;
  const candidates: OracleCandidate[] = finalOrder.map((p) => {
    const b = p.brewer;
    const matched = taste ? tasteFitOf(b.method, taste) === 2 : false;
    const why: string[] = [
      `มือ LV.${skill}/5 (${SKILLS[skill].th}) → เป้าหมายคุมมือ ~${targetH}/10 · ตัวนี้คุมมือ ${b.stats.handling}/10 ให้อภัย ${b.stats.forgiveness}/10`,
      SLOT_WHY[p.slot],
    ];
    if (taste) {
      why.push(
        matched
          ? `ถ้วยที่ชิมไปทาง${TASTE_TH[taste]} · วิธี ${b.method} อยู่ในช่องที่เข้ากับโทนนั้น (ตาราง TEAM DEFAULT ไม่ใช่ผลวัด)`
          : `ถ้วยที่ชิมไปทาง${TASTE_TH[taste]} แต่ไม่มีตัวที่ทั้งเข้ากับรสและพอดีกับมือ → เลือกความพอดีกับมือก่อน`
      );
    } else {
      why.push("ยังไม่มีข้อมูลชิม → ตัดสินจากระดับมืออย่างเดียว");
    }
    why.push(
      p.cap === "scaled"
        ? `จุ ~${b.maxWater} ml — แอปจะลดโดส/น้ำให้พอดีกับ ${need} ml`
        : `จุ ~${b.maxWater} ml — พอสำหรับ ${need} ml (${cups} ถ้วย)`
    );
    return { brewer: b, slot: p.slot, matched, why };
  });

  return { skill, rank: rankOf(skill), taste, need, cups, candidates };
}
