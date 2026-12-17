/**
 * Grinder cross-reference — one grind size, five grinders.
 *
 * The recipe ladder in `foundation.ts` is written in Comandante C40 clicks
 * ("medium · 20–22 clicks (C40)"). Clicks are only meaningful on the grinder
 * they were written for, so this module pins every ladder step to a nominal
 * micron size and converts it to the other grinders the shop owns.
 *
 * Sources (checked 2026-12-12):
 * - Comandante C40 MK4: ~30 µm/click. Comandante publishes no micron figure;
 *   the step size is a community measurement (mikron.coffee). Honest Coffee
 *   Guide lists the full range as 0–1090 µm over ~40 clicks.
 * - Timemore Sculptor 064S: 235–1035 µm across the 0–16 dial → ~50 µm per
 *   whole number, ~5 µm per 0.1 micro-hash (Honest Coffee Guide).
 * - Timemore Sculptor 078S: 235–1235 µm across the 0–16 dial → ~62.5 µm per
 *   whole number (Honest Coffee Guide; home-barista thread pitch ≈ 0.6 mm/rev).
 * - Mazzer Omega: 33 µm per click (Mazzer product spec).
 * - Mazzer Omega X: 11 µm per click (Mazzer product spec).
 *
 * These are nominal burr-gap/aperture figures, not sieve (ro-tap) results.
 * Real particle size shifts with burr set, RPM, roast and feed rate, so treat
 * every number here as a starting point and move 1–2 steps on taste.
 */

export type GrindKey = "fine" | "medium-fine" | "medium" | "medium-coarse" | "coarse";

export const C40_UM_PER_CLICK = 30;

/** Ladder used by `brew()` in foundation.ts — mid-click of each band. */
export const GRIND_LADDER: {
  key: GrindKey;
  /** C40 click band, as printed in the recipe readout */
  clicks: [number, number];
  /** nominal aperture at the middle of the band */
  um: number;
}[] = [
  { key: "fine", clicks: [16, 18], um: 17 * C40_UM_PER_CLICK },
  { key: "medium-fine", clicks: [18, 20], um: 19 * C40_UM_PER_CLICK },
  { key: "medium", clicks: [20, 22], um: 21 * C40_UM_PER_CLICK },
  { key: "medium-coarse", clicks: [23, 25], um: 24 * C40_UM_PER_CLICK },
  { key: "coarse", clicks: [26, 28], um: 27 * C40_UM_PER_CLICK },
];

export const GRIND_KEY_OF = (name: string): GrindKey | null => {
  const hit = GRIND_LADDER.find((g) => g.key === name.trim().toLowerCase());
  return hit ? hit.key : null;
};

/** Nominal micron size for a recipe grind label ("medium" → 630 µm). */
export function grindMicrons(name: string): number | null {
  const key = GRIND_KEY_OF(name);
  if (!key) return null;
  return GRIND_LADDER.find((g) => g.key === key)!.um;
}

export type GrinderRef = {
  id: string;
  name: string;
  /** µm of aperture change per click (or per dial number for stepless dials) */
  stepUm: number;
  /** stepless dial: dial unit count + range, so we can print e.g. "7.9" */
  dial?: { min: number; max: number; loUm: number; hiUm: number; unit: string };
  /** factory / community starting band for filter & espresso */
  band: string;
  /** how the derived value should be printed */
  format: (um: number) => string;
  /** caveat only shown when the grinder needs it */
  caveat?: string;
};

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** Mazzer's ring is numbered "10+2" (= notch 10, click 2); 4 clicks per notch. */
const mazzerRing = (clicks: number) => {
  const n = Math.max(0, Math.round(clicks));
  return `${Math.floor(n / 4)}+${n % 4}`;
};

export const GRINDERS: GrinderRef[] = [
  {
    id: "c40",
    name: "Comandante C40 MK4",
    stepUm: C40_UM_PER_CLICK,
    band: "V60 15–25 · Espresso 7–13 · FP 26–40 clicks",
    format: (um) => `${Math.round(um / C40_UM_PER_CLICK)} clicks`,
  },
  {
    id: "064s",
    name: "Timemore Sculptor 064S",
    stepUm: 5,
    dial: { min: 0, max: 16, loUm: 235, hiUm: 1035, unit: "" },
    band: "V60 3.3–9.3 · Espresso 0–2.9",
    format: (um) => {
      const v = (um - 235) / ((1035 - 235) / 16);
      return clamp(v, 0, 16).toFixed(1);
    },
    caveat: "dial 0–16 · 0.1 = 5 µm",
  },
  {
    id: "078s",
    name: "Timemore Sculptor 078S",
    stepUm: 3,
    dial: { min: 0, max: 16, loUm: 235, hiUm: 1235, unit: "" },
    band: "filter ~5.5–9 · Espresso 0.8–2.4",
    format: (um) => {
      const v = (um - 235) / ((1235 - 235) / 16);
      return clamp(v, 0, 16).toFixed(1);
    },
    caveat: "dial 0–16 · 0.1 ≈ 6 µm",
  },
  {
    id: "omega",
    name: "Mazzer Omega",
    stepUm: 33,
    band: "Mazzer: Filter 9–10+1 · Espresso 4–7",
    format: (um) => `${Math.round(um / 33)} clicks (${mazzerRing(um / 33)})`,
    caveat: "33 µm/click — โรงงานนับ ring ไม่ตรง µm เริ่มที่ค่านี้แล้วขยับตามรส",
  },
  {
    id: "omega-x",
    name: "Mazzer Omega X",
    stepUm: 11,
    band: "Mazzer: Filter 10+8–20+2 · Espresso 8–10+4",
    format: (um) => `${Math.round(um / 11)} clicks (${mazzerRing(um / 11)})`,
    caveat: "11 µm/click — 3× ละเอียดกว่า Omega",
  },
];

/** Every grinder's setting for the given nominal micron target. */
export function crossRef(um: number) {
  return GRINDERS.map((g) => ({ grinder: g, setting: g.format(um) }));
}
