// BAD TASTE — coffee-sensory defect checklist + automatic dial-in deltas.
// References: SCA flavour wheel categories (bitter / sour / astringent / papery …)
// combined with common barista dial-in practice. The numbers are TEAM DEFAULT —
// they are starting nudges for the next cup, not lab-measured corrections.

export type BadTasteId =
  | "bitter"
  | "astringent"
  | "sour"
  | "weak"
  | "harsh"
  | "burnt"
  | "earthy"
  | "papery"
  | "metallic"
  | "ferment"
  | "salty";

export type BadTaste = {
  id: BadTasteId;
  th: string;
  en: string;
  /** what it tastes/feels like in the cup */
  cue: string;
  /** usual cause, short */
  cause: string;
  /** what the app does about it, short */
  fix: string;
  dTemp: number;
  dRatio: number;
  /** grinder clicks, negative = finer */
  dGrind: number;
  /** extra bloom seconds */
  dBloom: number;
};

export const BAD_TASTES: BadTaste[] = [
  {
    id: "bitter",
    th: "ขม",
    en: "Bitter",
    cue: "ขมค้างปลายลิ้น · กลบความหวาน",
    cause: "สกัดเกิน (over-extraction)",
    fix: "ลดอุณหภูมิ 2 °C · บดหยาบขึ้น 1 click",
    dTemp: -2,
    dRatio: 0,
    dGrind: 1,
    dBloom: 0,
  },
  {
    id: "astringent",
    th: "ฝาด",
    en: "Astringent",
    cue: "ฝาด/สากลิ้น · ลิ้นแห้งหลังกลืน",
    cause: "สกัดเกิน + คนแรง/เทกระแทกกาก",
    fix: "ลดอุณหภูมิ 2 °C · บดหยาบขึ้น 1 click · เทนุ่มลง",
    dTemp: -2,
    dRatio: 0,
    dGrind: 1,
    dBloom: 0,
  },
  {
    id: "sour",
    th: "เปรี้ยว",
    en: "Sour / Under",
    cue: "เปรี้ยวแหลม · คันลิ้น · หวานไม่มา",
    cause: "สกัดไม่พอ (under-extraction)",
    fix: "+2 °C · บดละเอียดขึ้น 1 click · ยืด bloom 5 วิ",
    dTemp: 2,
    dRatio: 0,
    dGrind: -1,
    dBloom: 5,
  },
  {
    id: "weak",
    th: "จืด",
    en: "Watery / Weak",
    cue: "บางน้ำ · กลิ่นเบา · จบเร็ว",
    cause: "ratio ยืดเกินหรือ dose น้อย",
    fix: "ลด ratio 1 สเต็ป (เข้มขึ้น) · บดละเอียดขึ้น 1 click",
    dTemp: 1,
    dRatio: -1,
    dGrind: -1,
    dBloom: 0,
  },
  {
    id: "harsh",
    th: "ฝืด/โคลน",
    en: "Harsh / Muddy",
    cue: "รสกลมกลืนกันหมด · ไม่มีมิติ · หนักปาก",
    cause: "agitation มาก + น้ำขังในกาก",
    fix: "ลดการคน/เทวน · บดหยาบขึ้น 1 click · ลด temp 1 °C",
    dTemp: -1,
    dRatio: 0,
    dGrind: 1,
    dBloom: 0,
  },
  {
    id: "burnt",
    th: "ไหม้/รมควัน",
    en: "Burnt / Smoky",
    cue: "กลิ่นไหม้ · ขมแบบถ่าน · ค้างคอ",
    cause: "คั่วเข้ม/อุณหภูมิน้ำสูงเกิน",
    fix: "ลดอุณหภูมิ 3 °C · บดหยาบขึ้น 1 click · จบเร็วขึ้น",
    dTemp: -3,
    dRatio: 0,
    dGrind: 1,
    dBloom: 0,
  },
  {
    id: "earthy",
    th: "ดิน/ไม้",
    en: "Earthy / Woody",
    cue: "กลิ่นดิน ไม้แห้ง ฝุ่น · หวานกลบ",
    cause: "เมล็ดแก่คั่ว/สกัดไม่พอ",
    fix: "+1 °C · บดละเอียดขึ้น 1 click",
    dTemp: 1,
    dRatio: 0,
    dGrind: -1,
    dBloom: 0,
  },
  {
    id: "papery",
    th: "กระดาษ",
    en: "Papery",
    cue: "กลิ่นกระดาษแห้ง · แห้งคอ",
    cause: "ไม่ได้ล้างกระดาษ / กระดาษค้าง",
    fix: "ล้างกระดาษด้วยน้ำร้อนก่อน · ยืด bloom 5 วิ",
    dTemp: 1,
    dRatio: 0,
    dGrind: 0,
    dBloom: 5,
  },
  {
    id: "metallic",
    th: "โลหะ",
    en: "Metallic",
    cue: "รสคาวโลหะ · ปลายลิ้นแปลก",
    cause: "น้ำ/ใบมีด grind หรือกากค้างเครื่อง",
    fix: "ลด temp 1 °C · บดหยาบขึ้น 1 click · ล้างเครื่อง",
    dTemp: -1,
    dRatio: 0,
    dGrind: 1,
    dBloom: 0,
  },
  {
    id: "ferment",
    th: "หมัก/ค้างคาว",
    en: "Ferment / Medicinal",
    cue: "กลิ่นหมัก เปรี้ยวฉุน · คล้ายยา",
    cause: "process หมักแรง หรือน้ำร้อนเกิน",
    fix: "ลด temp 2 °C · บดหยาบขึ้น 1 click",
    dTemp: -2,
    dRatio: 0,
    dGrind: 1,
    dBloom: 0,
  },
  {
    id: "salty",
    th: "เค็ม",
    en: "Salty",
    cue: "เค็มปลายลิ้น · ไม่หวาน",
    cause: "น้ำแร่สูง / สกัดไม่พอ",
    fix: "+1 °C · บดละเอียดขึ้น 1 click · ตรวจน้ำ",
    dTemp: 1,
    dRatio: 0,
    dGrind: -1,
    dBloom: 0,
  },
];

const BY_ID = new Map(BAD_TASTES.map((b) => [b.id, b]));

export function badTasteOf(id: string): BadTaste | undefined {
  return BY_ID.get(id as BadTasteId);
}

export type Tuning = {
  dTemp: number;
  dRatio: number;
  dGrind: number;
  dBloom: number;
  /** per-taste explanation, in the order selected */
  reasons: { id: BadTasteId; th: string; en: string; fix: string }[];
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/**
 * Sum the deltas of every selected defect and keep the result inside a range a
 * human can actually brew (temp 84–96 °C, ratio 12–19, grind ±2 clicks, bloom +15 s).
 * Overlapping defects (ขม + ฝาด) are summed but capped so one cup never asks for
 * a 10 °C swing.
 */
export function tuneFrom(ids: readonly string[]): Tuning {
  let dTemp = 0;
  let dRatio = 0;
  let dGrind = 0;
  let dBloom = 0;
  const reasons: Tuning["reasons"] = [];

  for (const id of ids) {
    const b = badTasteOf(id);
    if (!b) continue;
    dTemp += b.dTemp;
    dRatio += b.dRatio;
    dGrind += b.dGrind;
    dBloom += b.dBloom;
    reasons.push({ id: b.id, th: b.th, en: b.en, fix: b.fix });
  }

  return {
    dTemp: clamp(dTemp, -4, 4),
    dRatio: clamp(dRatio, -2, 2),
    dGrind: clamp(dGrind, -2, 2),
    dBloom: clamp(dBloom, -10, 15),
    reasons,
  };
}

export function isBadTaste(id: string): id is BadTasteId {
  return BY_ID.has(id as BadTasteId);
}
