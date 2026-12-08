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

export type Pour = { at: string; toG: string };

export type Recipe = {
  doseG: number;
  waterG: number;
  ratio: number;
  tempC: number;
  grind: string;
  clicks: string;
  bloom: string;
  pours: Pour[];
  total: string;
  confidence: Confidence;
  notes: string[];
  dialIn: { tooSour: string; tooBitter: string };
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
  override?: { doseG?: number; ratio?: number; tempC?: number }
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

  const grind =
    acid >= 4 || prefs.taste === "sour"
      ? "medium-fine"
      : body >= 4 || prefs.taste === "sweet"
        ? "medium-coarse"
        : "medium";
  const clicks =
    grind === "medium-fine" ? "18–20 clicks (C40)" : grind === "medium-coarse" ? "23–25 clicks (C40)" : "20–22 clicks (C40)";

  const waterG = Math.round(doseG * finalRatio);
  const bloomG = Math.round(doseG * 2.5);
  const pours: Pour[] = [
    { at: "0:45", toG: `${Math.round(waterG * 0.35)} g` },
    { at: "1:20", toG: `${Math.round(waterG * 0.68)} g` },
    { at: "1:55", toG: `${waterG} g` },
  ];

  const notes: string[] = [];
  if (acid >= 4) notes.push("acidity สูง → ดึงสมดุลด้วยน้ำร้อนขึ้นเล็กน้อยและเทช้า ๆ");
  if (sweet >= 4) notes.push("sweetness สูง → รักษาความหวานด้วยอุณหภูมิกลางและ ratio ไม่จัด");
  if (body <= 2) notes.push("body เบา → เพิ่มเนื้อด้วย ratio เข้มขึ้นเล็กน้อย");
  if (body >= 4) notes.push("body หนัก → บดหยาบขึ้นและเทนุ่มลงเพื่อไม่ให้ขม");
  if (prefs.taste === "sour") notes.push("เลือกโทนเปรี้ยว → คุมอุณหภูมิให้ต่ำลงและบดหยาบขึ้น");
  if (prefs.taste === "sweet") notes.push("เลือกโทนหวาน → ดึงการสกัดด้วยบดละเอียดขึ้นและเทช้าลง");
  if (notes.length === 0) notes.push("โปรไฟล์กลาง ๆ → เริ่มจากสูตรสมดุลแล้วปรับตาม tasting");

  return {
    doseG,
    waterG,
    ratio: finalRatio,
    tempC: finalTemp,
    grind,
    clicks,
    bloom: `${bloomG} g / 40 s`,
    pours,
    total: "2:45–3:10",
    confidence: confidenceFor(profile, s),
    notes,
    dialIn: {
      tooSour: "บดละเอียดขึ้น 1 click · +1 °C · ยืด bloom อีก 5 วิ",
      tooBitter: "บดหยาบขึ้น 1 click · −1 °C · ลดน้ำช่วงท้าย",
    },
  };
}
