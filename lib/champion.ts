// Reference numbers from published champion routines (one recipe per device).
//
// Source: pourist.app — public recipe pages, schema.org Recipe JSON-LD.
// Stored as NUMBERS ONLY. No author names, no copied prose: the app labels these
// as "CHAMPION REF" and never says who brewed it (Parkee, 2026-12-09).
// Numbers are a reference, not the app's own recipe and not a claim we tested it.

import raw from "./champion-refs.json";

export type ChampionPour = { at: string; toG: number; valve: string | null };

export type ChampionRef = {
  doseG: number | null;
  waterG: number | null;
  tempC: number | null;
  totalSec: number | null;
  pours: ChampionPour[];
  source: string;
};

type RawRef = {
  doseG: number | null;
  waterG: number | null;
  tempC: number | null;
  totalSec: number | null;
  pours: { at: string; toG: string; valve: string | null }[];
  source: string;
};

const TABLE = raw as Record<string, RawRef>;

export function championRef(brewerId: string | null | undefined): ChampionRef | null {
  if (!brewerId) return null;
  const r = TABLE[brewerId];
  if (!r) return null;

  // Source data lists the water added per pour; the app shows running totals.
  let acc = 0;
  const pours = r.pours.map((p) => {
    acc += parseInt(p.toG.replace(/\D/g, ""), 10) || 0;
    return { at: p.at, toG: acc, valve: p.valve };
  });

  return {
    doseG: r.doseG,
    waterG: r.waterG ?? (acc || null),
    tempC: r.tempC,
    totalSec: r.totalSec,
    pours,
    source: r.source,
  };
}

export function clockShort(sec: number | null): string {
  if (sec == null) return "—";
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}
