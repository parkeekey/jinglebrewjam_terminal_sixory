import type { TasteProfile } from "./foundation";

const KEY = "jingle.tasteProfiles.v1";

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
