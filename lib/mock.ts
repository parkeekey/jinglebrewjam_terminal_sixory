export const SCORE_KEYS = [
  "fragrance",
  "aroma",
  "acidity",
  "sweetness",
  "flavor",
  "mouthfeel",
  "aftertaste",
  "overall",
] as const;

export type ScoreKey = (typeof SCORE_KEYS)[number];

export type Pour = { at: string; toG: string };

export type Recipe = {
  doseG: string;
  waterG: string;
  ratio: string;
  tempC: string;
  grind: string;
  clicks: string;
  bloom: string;
  pours: Pour[];
  total: string;
};

export type Bean = {
  id: string;
  name: string;
  roaster: string;
  roast: string;
  process: string;
  origin: string;
  scores: Record<ScoreKey, number>;
  descriptors: string[];
  recipe: Recipe;
  confidence: "high" | "medium" | "low";
  alternative: string;
  dialIn: { tooSour: string; tooBitter: string };
};

// DEMO DATA ONLY — every bean below is a placeholder profile for UI work.
// Replace with real Coffee Tasting Lab exports (JSON/CSV) before the event.
export const BEANS: Bean[] = [
  {
    id: "keffa",
    name: "Keffa",
    roaster: "Honest Coffee Roaster",
    roast: "Light",
    process: "Washed",
    origin: "Ethiopia",
    scores: {
      fragrance: 8,
      aroma: 8,
      acidity: 8,
      sweetness: 7,
      flavor: 8,
      mouthfeel: 6,
      aftertaste: 7,
      overall: 8,
    },
    descriptors: ["floral", "bergamot", "honey"],
    recipe: {
      doseG: "20 g",
      waterG: "320 g",
      ratio: "1:16",
      tempC: "93 °C",
      grind: "medium-fine",
      clicks: "18–20 clicks (C40)",
      bloom: "60 g / 40 s",
      pours: [
        { at: "0:45", toG: "120 g" },
        { at: "1:20", toG: "220 g" },
        { at: "1:55", toG: "320 g" },
      ],
      total: "2:50–3:10",
    },
    confidence: "medium",
    alternative: "cooler & thinner → 92 °C, 1:17, same grind",
    dialIn: {
      tooSour: "grind finer 1 click · +1 °C · extend bloom 5 s",
      tooBitter: "grind coarser 1 click · −1 °C · shorten 2nd pour",
    },
  },
  {
    id: "gummy",
    name: "Colombia Castillo Gummy Berry",
    roaster: "Sixory / Hacking",
    roast: "Light",
    process: "Anaerobic co-ferment",
    origin: "Colombia",
    scores: {
      fragrance: 8,
      aroma: 9,
      acidity: 7,
      sweetness: 9,
      flavor: 9,
      mouthfeel: 7,
      aftertaste: 8,
      overall: 9,
    },
    descriptors: ["strawberry", "gummy candy", "tropical"],
    recipe: {
      doseG: "20 g",
      waterG: "300 g",
      ratio: "1:15",
      tempC: "91 °C",
      grind: "medium",
      clicks: "20–22 clicks (C40)",
      bloom: "50 g / 45 s",
      pours: [
        { at: "0:50", toG: "110 g" },
        { at: "1:25", toG: "200 g" },
        { at: "2:00", toG: "300 g" },
      ],
      total: "2:40–3:00",
    },
    confidence: "medium",
    alternative: "brighter cup → 93 °C, 1:16, keep dose",
    dialIn: {
      tooSour: "grind finer 1 click · +1 °C",
      tooBitter: "grind coarser 1 click · −2 °C · gentler final pour",
    },
  },
  {
    id: "earthtone",
    name: "Earthtone",
    roaster: "Sixory",
    roast: "Medium",
    process: "not recorded",
    origin: "Thailand",
    scores: {
      fragrance: 7,
      aroma: 7,
      acidity: 6,
      sweetness: 7,
      flavor: 7,
      mouthfeel: 8,
      aftertaste: 6,
      overall: 7,
    },
    descriptors: ["cocoa", "nutty", "brown sugar"],
    recipe: {
      doseG: "20 g",
      waterG: "300 g",
      ratio: "1:15",
      tempC: "90 °C",
      grind: "medium",
      clicks: "22–24 clicks (C40)",
      bloom: "50 g / 35 s",
      pours: [
        { at: "0:40", toG: "110 g" },
        { at: "1:15", toG: "200 g" },
        { at: "1:50", toG: "300 g" },
      ],
      total: "2:30–2:50",
    },
    confidence: "low",
    alternative: "more body → 1:14, 89 °C, one extra gentle pour",
    dialIn: {
      tooSour: "grind finer 1 click · +1 °C",
      tooBitter: "grind coarser 1 click · −1 °C · stop 10 g earlier",
    },
  },
  {
    id: "rank2",
    name: "Thai Rank 2 (Secret farm)",
    roaster: "Hacking Coffee Roaster",
    roast: "Light",
    process: "not recorded",
    origin: "Thailand",
    scores: {
      fragrance: 7,
      aroma: 8,
      acidity: 7,
      sweetness: 7,
      flavor: 8,
      mouthfeel: 6,
      aftertaste: 7,
      overall: 7,
    },
    descriptors: ["citrus", "floral", "tea-like"],
    recipe: {
      doseG: "20 g",
      waterG: "320 g",
      ratio: "1:16",
      tempC: "93 °C",
      grind: "medium-fine",
      clicks: "18–20 clicks (C40)",
      bloom: "60 g / 40 s",
      pours: [
        { at: "0:45", toG: "120 g" },
        { at: "1:20", toG: "220 g" },
        { at: "1:55", toG: "320 g" },
      ],
      total: "2:50–3:10",
    },
    confidence: "low",
    alternative: "rounder body → 92 °C, 1:15, slightly coarser",
    dialIn: {
      tooSour: "grind finer 1 click · +1 °C",
      tooBitter: "grind coarser 1 click · −1 °C",
    },
  },
];
