// Local-only brew log: finish time + satisfaction face.
// Nothing leaves the device. One key, one array.

export type BrewRating = "down" | "flat" | "up";

export type BrewLogEntry = {
  at: number;
  seconds: number; // elapsed brew time
  rating: BrewRating;
  brewerId?: string;
  brewerName?: string;
  profileLabel?: string;
};

const KEY = "jingle.brewLog.v1";

export function loadBrewLog(): BrewLogEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as BrewLogEntry[]) : [];
  } catch {
    return [];
  }
}

export function addBrewLog(entry: BrewLogEntry): BrewLogEntry[] {
  if (typeof window === "undefined") return [];
  const next = [entry, ...loadBrewLog()].slice(0, 50);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // storage blocked — keep going, this is decoration not a ledger
  }
  return next;
}

export function clockMs(ms: number): string {
  const total = Math.max(0, ms);
  const m = Math.floor(total / 60000);
  const s = Math.floor((total % 60000) / 1000);
  const d = Math.floor((total % 1000) / 100);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${d}`;
}
