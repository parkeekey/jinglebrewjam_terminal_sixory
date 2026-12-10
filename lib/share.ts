import { DESCRIPTORS, emptyScores, type Level, type Prefs, type TasteProfile } from "./foundation";

/**
 * Offline share code.
 *
 * Everything the recipe needs is packed into the code itself, so anyone can
 * rebuild the exact same recipe with no server and no account.
 *
 * Layout v2 (53 bits, padded to 55 = 11 chars of 5 bits, + 1 checksum char):
 *   version 3 | hasProfile 1 | level 2 | taste 2 | strength 2
 *   dose 5 (15-25 fits) | ratio 5 | temp 5 (tempC - 80)
 *   scores 6 x 3 | descriptors 10
 *
 * v1 codes (before the third recipe level) are still decodable:
 *   version 3 | hasProfile 1 | mode 1 | taste 2 | strength 2 | dose 6 | ...
 */

export const SHARE_VERSION = 2;
export const SHARE_PREFIX = "JB3";

const LEVELS = ["beginner", "pro", "competition"] as const;

// Crockford base32: no I, L, O, U — avoids most typing mistakes.
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";

export type SharePayload = {
  profile: TasteProfile | null;
  prefs: Prefs;
  mode: Level;
  overrides: { doseG?: number; ratio?: number; tempC?: number };
};

const TASTE = ["sweet", "sour", "balanced"] as const;
const STRENGTH = ["light", "medium", "strong"] as const;

function push(bits: number[], value: number, width: number) {
  const v = Math.max(0, Math.min(value, (1 << width) - 1));
  for (let i = width - 1; i >= 0; i--) bits.push((v >> i) & 1);
}

function take(bits: number[], cursor: { i: number }, width: number) {
  let v = 0;
  for (let k = 0; k < width; k++) v = (v << 1) | bits[cursor.i++];
  return v;
}

function descriptorBits(names: string[] | undefined): number {
  let mask = 0;
  (names ?? []).forEach((n) => {
    const idx = DESCRIPTORS.indexOf(n as (typeof DESCRIPTORS)[number]);
    if (idx >= 0) mask |= 1 << idx;
  });
  return mask;
}

export function encodeShare(payload: SharePayload): string {
  const { profile, prefs, mode, overrides } = payload;
  const scores = profile?.scores ?? emptyScores();
  const bits: number[] = [];

  push(bits, SHARE_VERSION, 3);
  push(bits, profile ? 1 : 0, 1);
  push(bits, LEVELS.indexOf(mode), 2);
  push(bits, TASTE.indexOf(prefs.taste), 2);
  push(bits, STRENGTH.indexOf(prefs.strength), 2);
  push(bits, Math.round(overrides.doseG ?? 20), 5);
  push(bits, Math.round(overrides.ratio ?? 16), 5);
  push(bits, Math.round((overrides.tempC ?? 91) - 80), 5);
  (["aroma", "acidity", "sweetness", "mouthfeel", "body", "aftertaste"] as const).forEach(
    (k) => push(bits, scores[k], 3)
  );
  push(bits, descriptorBits(profile?.descriptors), 10);

  while (bits.length % 5 !== 0) bits.push(0);

  let body = "";
  for (let i = 0; i < bits.length; i += 5) {
    const v = bits.slice(i, i + 5).reduce((acc, b) => (acc << 1) | b, 0);
    body += ALPHABET[v];
  }

  const checksum =
    ALPHABET[
      (body.split("").reduce((sum, ch) => sum + ALPHABET.indexOf(ch), 0) + SHARE_VERSION) % 32
    ];

  const full = body + checksum;
  return [SHARE_PREFIX, full.slice(0, 4), full.slice(4, 8), full.slice(8)].join("-");
}

export function decodeShare(input: string): SharePayload | null {
  const raw = input
    .trim()
    .toUpperCase()
    .replace(/^.*#R=/i, "")
    .replace(/[^0-9A-Z]/g, "")
    .replace(/^JB3/, "");

  if (raw.length !== 12) return null;

  const chars = raw.split("");
  const body = chars.slice(0, 11).join("");
  const checksum = chars[11];
  if ([...body].some((ch) => ALPHABET.indexOf(ch) < 0)) return null;

  const bits: number[] = [];
  for (const ch of body) {
    const v = ALPHABET.indexOf(ch);
    for (let i = 4; i >= 0; i--) bits.push((v >> i) & 1);
  }

  const cursor = { i: 0 };
  const version = take(bits, cursor, 3);
  const expectedFor = (v: number) =>
    ALPHABET[
      (body.split("").reduce((sum, ch) => sum + ALPHABET.indexOf(ch), 0) + v) % 32
    ];
  if (version !== 1 && version !== SHARE_VERSION) return null;
  if (checksum !== expectedFor(version)) return null;

  const hasProfile = take(bits, cursor, 1) === 1;
  const mode: Level =
    version >= 2
      ? (LEVELS[take(bits, cursor, 2)] ?? "pro")
      : take(bits, cursor, 1) === 1
        ? "pro"
        : "beginner";
  const taste = TASTE[take(bits, cursor, 2)] ?? "balanced";
  const strength = STRENGTH[take(bits, cursor, 2)] ?? "medium";
  const doseG = take(bits, cursor, version >= 2 ? 5 : 6);
  const ratio = take(bits, cursor, 5);
  const tempC = take(bits, cursor, 5) + 80;

  const scores = {
    aroma: take(bits, cursor, 3),
    acidity: take(bits, cursor, 3),
    sweetness: take(bits, cursor, 3),
    mouthfeel: take(bits, cursor, 3),
    body: take(bits, cursor, 3),
    aftertaste: take(bits, cursor, 3),
  };
  const descMask = take(bits, cursor, 10);
  const descriptors = DESCRIPTORS.filter((_, idx) => (descMask >> idx) & 1);

  const profile: TasteProfile | null = hasProfile
    ? {
        id: `shared-${raw}`,
        label: "SHARED RECIPE",
        createdAt: Date.now(),
        scores,
        descriptors: [...descriptors],
      }
    : null;

  return { profile, prefs: { taste, strength }, mode, overrides: { doseG, ratio, tempC } };
}

export function shareLink(token: string): string {
  if (typeof window === "undefined") return token;
  const { origin, pathname } = window.location;
  return `${origin}${pathname}#r=${token}`;
}
