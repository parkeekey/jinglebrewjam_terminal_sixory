import rules from "./brew-rules.json";

export type TasteScores = {
  aroma: number;
  acidity: number;
  sweetness: number;
  mouthfeel: number;
  body: number;
  aftertaste: number;
};

export type TasteProfile = {
  id: string;
  label: string;
  createdAt: number;
  scores: TasteScores;
  descriptors: string[];
  note?: string;
};

export type Prefs = {
  taste: "sweet" | "sour" | "balanced";
  strength: "light" | "medium" | "strong";
};

export type Confidence = {
  band: "high" | "medium" | "low";
  low: number;
  high: number;
};

export type Pour = {
  at: string;
  toG: string;
  /** เวลาเทน้ำเข้า (water-in / delivery) ของขั้นนี้ ถ้าระบุไว้ — ให้ validator ใช้ค่านี้ตรง ๆ */
  deliverySec?: number;
  /** อัตราเทน้ำเข้า (g/s) ของขั้นนี้ ถ้าระบุไว้ — ใช้คำนวณเวลาเทแทนการเดา */
  flowGps?: number;
};

export type Level = "beginner" | "pro" | "competition";

// Pour flowrate band per recipe level, in grams per second.
// Parkee, 2026-12-09 (REPORTED): beginner–advance pours must be allowed to sit
// at "มากกว่า 4 g/s – 6 g/s". Competition is kept at the same band for now —
// TEAM DEFAULT, waiting for his number.
// อ่านจาก lib/brew-rules.json (pourRateBands) — TEAM DEFAULT รอเลขจริงจาก Parkee
export const POUR_RATE: Record<Level, { min: number; max: number }> = rules.pourRateBands;

export function pourRateMid(level: Level): number {
  const r = POUR_RATE[level];
  return (r.min + r.max) / 2;
}

/** seconds needed to pour `grams` inside the level's 4–6 g/s band */
export function pourSeconds(grams: number, level: Level, ms?: number): number {
  const rate = ms ?? pourRateMid(level);
  if (grams <= 0 || rate <= 0) return 0;
  return Math.max(2, Math.round(grams / rate));
}

// Pour structure per recipe level.
// TEAM DEFAULT (2026-12-09) — structure only; Parkee to confirm/replace the numbers.
const POUR_PLANS: Record<
  Level,
  { at: string[]; frac: number[]; bloomS: number; total: string; note: string }
> = {
  beginner: {
    at: ["0:45", "1:40"],
    frac: [0.45, 1],
    bloomS: 40,
    total: "2:30–3:00",
    note: "BEGINNER: เท 2 ครั้ง เวลากว้าง — ให้น้ำหนักรวมและเวลาจบตรงก่อน",
  },
  pro: {
    at: ["0:45", "1:20", "1:55"],
    frac: [0.35, 0.68, 1],
    bloomS: 40,
    total: "2:45–3:10",
    note: "",
  },
  competition: {
    at: ["0:40", "1:00", "1:20", "1:40", "2:00"],
    frac: [0.3, 0.5, 0.7, 0.88, 1],
    bloomS: 45,
    total: "2:30–2:50",
    note: "COMPETITION: 5 pours หน้าต่างแคบ · ต้องคอหงส์ + มือนิ่ง · ตัวเลขเป็นค่ากลางของทีม ยังรอพี่เคาะ",
  },
};

export type Recipe = {
  doseG: number;
  waterG: number;
  ratio: number;
  tempC: number;
  grind: string;
  clicks: string;
  bloom: string;
  /** เวลาเท bloom (water-in) ถ้าระบุ — ไม่ใช่เวลาพัก */
  bloomDeliverySec?: number;
  /** อัตราเท bloom (g/s) ถ้าระบุ */
  bloomFlowGps?: number;
  pours: Pour[];
  total: string;
  level: Level;
  confidence: Confidence;
  notes: string[];
  dialIn: { tooSour: string; tooBitter: string; sweet: string };
};

export const SCORE_FIELDS = [
  { key: "aroma", label: "Aroma", th: "กลิ่น" },
  { key: "acidity", label: "Acidity", th: "เปรี้ยว" },
  { key: "sweetness", label: "Sweetness", th: "หวาน" },
  { key: "mouthfeel", label: "Mouthfeel", th: "สัมผัส" },
  { key: "body", label: "Body", th: "เนื้อ" },
  { key: "aftertaste", label: "Aftertaste", th: "ปลายลิ้น" },
] as const;

export const DESCRIPTORS = [
  "Floral",
  "Citrus",
  "Berry",
  "Fruity",
  "Nutty",
  "Chocolate",
  "Caramel",
  "Herbal",
  "Tea-like",
  "Spice",
] as const;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function emptyScores(): TasteScores {
  return { aroma: 3, acidity: 3, sweetness: 3, mouthfeel: 3, body: 3, aftertaste: 3 };
}

function confidenceFor(profile: TasteProfile | null, scores: TasteScores): Confidence {
  const values = Object.values(scores);
  const avg = values.reduce((a, b) => a + b, 0) / values.length; // 0..5
  const spread = (Math.max(...values) - Math.min(...values)) / 5;
  const seed = hash(profile?.id ?? "quick");
  const jitter = (seed % 9) - 4; // seeded, reproducible -4..4

  const base = profile ? 46 + avg * 6 - spread * 8 : 38 + avg * 2;
  const low = Math.round(clamp(base + jitter - 3, 25, 88));
  const high = Math.round(clamp(low + 7, low + 3, 92));
  const band: Confidence["band"] = low >= 65 ? "high" : low >= 45 ? "medium" : "low";
  return { band, low, high };
}

export function brew(
  profile: TasteProfile | null,
  prefs: Prefs,
  override?: {
    doseG?: number;
    ratio?: number;
    tempC?: number;
    /** grinder clicks, negative = finer (auto dial-in from bad taste) */
    grindShift?: number;
    /** extra bloom seconds, negative = shorter */
    bloomExtraSec?: number;
  },
  level: Level = "pro"
): Recipe {
  const s = profile?.scores ?? emptyScores();
  const acid = s.acidity;
  const sweet = s.sweetness;
  const body = s.body;

  let temp = 91;
  if (sweet >= 4) temp += 1;
  if (acid >= 4) temp += 1;
  if (body <= 2) temp += 1;
  if (prefs.taste === "sweet") temp += 1;
  if (prefs.taste === "sour") temp -= 1;
  temp = Math.round(clamp(temp, 87, 95));

  let ratio = 16;
  if (prefs.strength === "strong" || body >= 4) ratio -= 1;
  if (prefs.strength === "light") ratio += 1;
  if (prefs.taste === "sour") ratio += 1;
  ratio = Math.round(clamp(ratio, 13, 18));

  const doseG = override?.doseG ?? 20;
  const finalRatio = override?.ratio ?? ratio;
  const finalTemp = override?.tempC ?? temp;

  // Grind ladder — the base grind comes from the bean profile, then the bad-taste
  // dial-in shifts it by clicks (negative = finer) without leaving the ladder.
  const GRIND_STEPS = [
    { name: "fine", clicks: "16–18 clicks (C40)" },
    { name: "medium-fine", clicks: "18–20 clicks (C40)" },
    { name: "medium", clicks: "20–22 clicks (C40)" },
    { name: "medium-coarse", clicks: "23–25 clicks (C40)" },
    { name: "coarse", clicks: "26–28 clicks (C40)" },
  ];
  const baseGrindIdx =
    acid >= 4 || prefs.taste === "sour"
      ? 1
      : body >= 4 || prefs.taste === "sweet"
        ? 3
        : 2;
  const grindIdx = Math.round(clamp(baseGrindIdx + (override?.grindShift ?? 0), 0, 4));
  const grind = GRIND_STEPS[grindIdx].name;
  const clicks = GRIND_STEPS[grindIdx].clicks;
  const waterG = Math.round(doseG * finalRatio);
  const bloomG = Math.round(doseG * 2.5);
  const plan = POUR_PLANS[level] ?? POUR_PLANS.pro;
  const bloomS = Math.round(clamp(plan.bloomS + (override?.bloomExtraSec ?? 0), 15, 90));
  const pours: Pour[] = plan.at.map((at, i) => ({
    at,
    toG: `${i === plan.at.length - 1 ? waterG : Math.round(waterG * plan.frac[i])} g`,
  }));

  const notes: string[] = [];
  if (acid >= 4) notes.push("acidity สูง → ดึงสมดุลด้วยน้ำร้อนขึ้นเล็กน้อยและเทช้า ๆ");
  if (sweet >= 4) notes.push("sweetness สูง → รักษาความหวานด้วยอุณหภูมิกลางและ ratio ไม่จัด");
  if (body <= 2) notes.push("body เบา → เพิ่มเนื้อด้วย ratio เข้มขึ้นเล็กน้อย");
  if (body >= 4) notes.push("body หนัก → บดหยาบขึ้นและเทนุ่มลงเพื่อไม่ให้ขม");
  if (prefs.taste === "sour") notes.push("เลือกโทนเปรี้ยว → คุมอุณหภูมิให้ต่ำลงและบดหยาบขึ้น");
  if (prefs.taste === "sweet") notes.push("เลือกโทนหวาน → ดึงการสกัดด้วยบดละเอียดขึ้นและเทช้าลง");
  if (notes.length === 0) notes.push("โปรไฟล์กลาง ๆ → เริ่มจากสูตรสมดุลแล้วปรับตาม tasting");
  if (plan.note) notes.push(plan.note);

  return {
    doseG,
    waterG,
    ratio: finalRatio,
    tempC: finalTemp,
    grind,
    clicks,
    bloom: `${bloomG} g / ${bloomS} s`,
    pours,
    total: plan.total,
    level,
    confidence: confidenceFor(profile, s),
    notes,
    dialIn: {
      tooSour: "บดละเอียดขึ้น 1 click · +1 °C · ยืด bloom อีก 5 วิ",
      tooBitter: "บดหยาบขึ้น 1 click · −1 °C · ลดน้ำช่วงท้าย",
      sweet:
        "หวานและตรงเป้า → ล็อกสูตรเดิม ชงซ้ำ 1–2 รอบ · ถ้าหวานเกิน → เพิ่ม ratio 1 สเต็ป หรือลดอุณหภูมิ 1 °C",
    },
  };
}
