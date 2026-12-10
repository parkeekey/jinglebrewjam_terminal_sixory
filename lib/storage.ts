import type { TasteProfile } from "./foundation";

const KEY = "jingle.tasteProfiles.v1";
const INTRO_KEY = "jingle.intro.v1";

export type Intro = { name: string; level: number; at: number };

export function loadIntro(): Intro | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(INTRO_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Intro;
    if (!parsed || typeof parsed.name !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveIntro(intro: Intro): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(INTRO_KEY, JSON.stringify(intro));
  } catch {
    // storage full or blocked — silently skip
  }
}

export function loadProfiles(): TasteProfile[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as TasteProfile[]) : [];
  } catch {
    return [];
  }
}

export function saveProfiles(list: TasteProfile[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // storage full or blocked — silently skip
  }
}

export function addProfile(profile: TasteProfile): TasteProfile[] {
  const next = [profile, ...loadProfiles()];
  saveProfiles(next);
  return next;
}

export function removeProfile(id: string): TasteProfile[] {
  const next = loadProfiles().filter((p) => p.id !== id);
  saveProfiles(next);
  return next;
}

export function newProfileId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `t-${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
}
