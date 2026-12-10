// Build-time snapshot of champion-brew reference numbers (one recipe per device).
//
// Source: pourist.app public recipe pages (schema.org Recipe JSON-LD, robots.txt Allow /).
// We store NUMBERS ONLY (dose / water / temp / step timings / total) and the site name.
// No author names, no copied prose — the app shows these as "CHAMPION REF", not as a person.
//
// Run: node scripts/fetch-champion-refs.mjs
// Output: lib/champion-refs.json

import { writeFile } from "node:fs/promises";

const BASE = "https://pourist.app";
const UA = { "user-agent": "Mozilla/5.0 (compatible; jingle-brew-jam/1.0)" };
const MAX_PAGES = 140;

const KEYWORDS = [
  ["mugen-switch-02", [/mugen[\s\S]{0,40}switch/i]],
  ["mugen-02", [/\bmugen\b/i]],
  ["v60-switch-02", [/switch/i]],
  ["v60-neo-02", [/\bneo\b/i]],
  ["origami-m", [/origami/i]],
  ["kalita-185", [/kalita/i]],
  ["orea-z1", [/\bz1\b/i]],
  ["orea-v4", [/orea/i]],
  ["clever-l", [/clever/i]],
  ["gx2-v2", [/gx2/i]],
  ["aeropress", [/aeropress/i]],
  ["hoop", [/\bhoop\b/i]],
  ["v60-02", [/v60/i]],
];

const CHAMPION = [/champion/i, /winning/i, /\b1st\b/i, /world brewers cup/i];

function pickDevice(text) {
  for (const [id, patterns] of KEYWORDS) {
    if (patterns.some((re) => re.test(text))) return id;
  }
  return null;
}

function ldRecipes(html) {
  const out = [];
  const re = /<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    try {
      const j = JSON.parse(m[1]);
      const arr = Array.isArray(j) ? j : [j];
      for (const node of arr) if (node && node["@type"] === "Recipe") out.push(node);
    } catch {
      /* ignore malformed blocks */
    }
  }
  return out;
}

function parseTotal(t) {
  const m = /^PT(?:(\d+)M)?(?:(\d+)S)?$/.exec(t ?? "");
  if (!m) return null;
  return (parseInt(m[1] ?? "0", 10) || 0) * 60 + (parseInt(m[2] ?? "0", 10) || 0);
}

function extract(url, r) {
  const ingredients = (r.recipeIngredient ?? []).join(" · ");
  const steps = (r.recipeInstructions ?? []).map((s) => s.text ?? "").join(" \n ");
  const description = r.description ?? "";
  const blob = `${r.name ?? ""} ${description} ${ingredients} ${steps}`;
  const deviceId = pickDevice(blob);
  if (!deviceId) return null;

  const doseG = parseFloat((/coffee[^0-9]{0,12}([0-9]+(?:\.[0-9]+)?)\s*g/i.exec(ingredients) ?? [])[1] ?? "");
  const waterG = parseFloat((/w(?:ater|brew water)[^0-9]{0,12}([0-9]+(?:\.[0-9]+)?)\s*g/i.exec(ingredients) ?? [])[1] ?? "");
  const tempC = parseInt((/([0-9]{2,3})\s*°\s?C/.exec(`${description} ${ingredients}`) ?? [])[1] ?? "", 10);

  const pours = [];
  for (const s of r.recipeInstructions ?? []) {
    const text = s.text ?? "";
    const at = /(\d{1,2}:\d{2})/.exec(text)?.[1] ?? null;
    const g = /pour\s+([0-9]+)\s*g/i.exec(text)?.[1] ?? null;
    const valve = /valve\s+(open|closed)/i.exec(text)?.[1]?.toLowerCase() ?? null;
    if (at && g) pours.push({ at, toG: `${g} g`, valve });
  }

  const scores = CHAMPION.reduce((acc, re, i) => acc + (re.test(blob) ? 10 - i : 0), 0);

  return {
    brewerId: deviceId,
    doseG: Number.isFinite(doseG) ? doseG : null,
    waterG: Number.isFinite(waterG) ? waterG : null,
    tempC: Number.isFinite(tempC) ? tempC : null,
    totalSec: parseTotal(r.totalTime),
    pours,
    score: scores,
    date: r.datePublished ?? "",
  };
}

const sitemap = await (await fetch(`${BASE}/sitemap.xml`, { headers: UA })).text();
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)]
  .map((m) => m[1])
  .filter(
    (u) =>
      u.includes("/en/recipes/") &&
      !/\/(competitions|authors|drippers|tags)(\/|$)/.test(u.replace("/en/recipes", ""))
  )
  .slice(0, MAX_PAGES);

console.log(`scanning ${urls.length} pages`);

const best = new Map();
let scanned = 0;

async function worker(queue) {
  while (queue.length) {
    const url = queue.shift();
    let html;
    try {
      html = await (await fetch(url, { headers: UA })).text();
    } catch {
      continue;
    }
    scanned++;
    for (const r of ldRecipes(html)) {
      const rec = extract(url, r);
      if (!rec || !rec.pours.length) continue;
      const prev = best.get(rec.brewerId);
      if (!prev || rec.score > prev.score || (rec.score === prev.score && rec.date > prev.date)) {
        best.set(rec.brewerId, rec);
      }
    }
  }
}

const queue = [...urls];
await Promise.all(Array.from({ length: 6 }, () => worker(queue)));

const out = {};
for (const [id, rec] of best) {
  out[id] = {
    doseG: rec.doseG,
    waterG: rec.waterG,
    tempC: rec.tempC,
    totalSec: rec.totalSec,
    pours: rec.pours.map((p) => ({ at: p.at, toG: p.toG, valve: p.valve })),
    source: "pourist.app",
  };
}

await writeFile("lib/champion-refs.json", JSON.stringify(out, null, 2) + "\n", "utf8");
console.log(`scanned ${scanned} · kept ${Object.keys(out).length} devices`);
console.log(Object.entries(out).map(([k, v]) => `${k}: ${v.pours.length} pours · ${v.totalSec}s`).join("\n"));
