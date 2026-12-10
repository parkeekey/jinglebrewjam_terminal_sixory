// Export everything the app *thinks* it knows into plain CSV so it can be audited.
// Reads the real modules (no re-implementation) and labels where every number came from.
// Run: node scripts/export-audit.mjs
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  BREWERS,
  suggestBrewers,
  MATERIAL_ADVICE,
  deliveryEstimateSec,
  agitationOf,
  fitToBrewer,
  methodPlan,
  variantsOf,
} from "../lib/brewers.ts";
import { POUR_RATE, pourSeconds, brew } from "../lib/foundation.ts";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const outDir = join(root, "audit");
mkdirSync(outDir, { recursive: true });

const BOM = "\uFEFF";

function csv(rows) {
  return (
    BOM +
    rows
      .map((r) =>
        r
          .map((v) => {
            const s = v === null || v === undefined ? "" : String(v);
            return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
          })
          .join(",")
      )
      .join("\r\n") +
    "\r\n"
  );
}

const LV = ["beginner", "pro", "competition"];
const CUP_OPTS = [1, 2, 4, 6];
const CONTROLS = [1, 2, 3, 4, 5];
const TASTES = ["balanced", "sweet", "sour"];

// ---------- 1. suggestions matrix (who the app can ever recommend) ----------
const sug = [];
const appear = new Map(); // id -> { count, slots:Set }
for (const taste of TASTES) {
  for (const cups of CUP_OPTS) {
    for (const control of CONTROLS) {
      const r = suggestBrewers({ control, gooseneck: true, cups, taste });
      const seen = [];
      for (const p of r.picks) {
        seen.push(p.brewer.id);
        const a = appear.get(p.brewer.id) ?? { count: 0, slots: new Set() };
        a.count += 1;
        a.slots.add(p.slot);
        appear.set(p.brewer.id, a);
        sug.push([
          taste,
          control,
          cups,
          r.picks.length,
          r.relaxed ?? "",
          p.slot,
          p.brewer.id,
          p.brewer.name,
          p.brewer.stats.handling,
          p.brewer.stats.forgiveness,
          p.cap,
          p.tasteWhy,
          p.why,
        ]);
      }
      sug.push([taste, control, cups, r.picks.length, r.relaxed ?? "", "—", "NOT_PICKED", seen.join(" | "), "", "", "", "", ""]);
    }
  }
}
writeFileSync(
  join(outDir, "01-suggestions.csv"),
  csv([
    ["taste", "control_1to5", "cups", "picks", "relaxed", "slot", "brewer_id", "brewer_or_note", "handling", "forgiveness", "capacity", "taste_why", "why_text"],
    ...sug,
  ])
);

// ---------- 2. brewer table ----------
const refs = JSON.parse(readFileSync(join(root, "lib", "champion-refs.json"), "utf8"));
const refKeys = new Set(Object.keys(refs.devices ?? refs));

const brewerRows = BREWERS.map((b) => {
  const m = MATERIAL_ADVICE[b.id];
  const a = appear.get(b.id);
  return [
    b.id,
    b.name,
    b.short,
    b.cls,
    b.method,
    b.cups,
    b.maxWater,
    b.maxDose,
    b.gooseneck ? "yes" : "no",
    b.paper,
    b.requires.join(" / "),
    b.stats.handling,
    b.stats.flow,
    b.stats.technique,
    b.stats.forgiveness,
    m?.suggested ?? "NOT_IN_DATA",
    m?.rec ?? "",
    m?.has?.join(" ") ?? "",
    m ? "brewers-database.md" : "NOT_IN_DATA",
    refKeys.has(b.id) ? "yes" : "no",
    a?.count ?? 0,
    a ? [...a.slots].join(" ") : "",
  ];
});
writeFileSync(
  join(outDir, "02-brewers.csv"),
  csv([
    [
      "id", "name", "short", "class", "method", "cups", "maxWater_ml", "maxDose_g", "gooseneck",
      "paper", "requires", "handling", "flow", "technique", "forgiveness",
      "material_suggested", "material_rec", "material_has", "material_source",
      "champion_ref", "times_suggested_of_20", "slots_seen",
    ],
    ...brewerRows,
  ])
);

// ---------- 3. recipe plans + derived timing ----------
const v60 = BREWERS.find((b) => b.id === "v60-02") ?? null;
const drainEst = deliveryEstimateSec(v60);
const planRows = [];
for (const level of LV) {
  const r = brew(null, { taste: "balanced", strength: "medium" }, undefined, level);
  const rate = POUR_RATE[level];
  let prev = 0;
  r.pours.forEach((p, i) => {
    const cum = Number(String(p.toG).replace(/[^\d.]/g, "")) || 0;
    const added = Math.max(0, cum - prev);
    const isLast = i === r.pours.length - 1;
    const pourSec = pourSeconds(added, level);
    planRows.push([
      level,
      r.doseG,
      r.waterG,
      r.ratio,
      r.tempC,
      r.grind,
      r.clicks,
      r.bloom,
      r.total,
      i + 1,
      p.at,
      cum,
      added,
      pourSec,
      `${rate.min}-${rate.max}`,
      drainEst,
      "NOT_MEASURED",
    ]);
    prev = cum;
  });
}
writeFileSync(
  join(outDir, "03-plans.csv"),
  csv([
    [
      "level", "dose_g", "water_g", "ratio", "temp_c", "grind", "clicks", "bloom", "total",
      "pour_no", "pour_at", "cumulative_g", "added_g", "pour_sec_at_5gps",
      "pour_rate_band_gps", "drain_est_sec", "measured",
    ],
    ...planRows,
  ])
);

// ---------- 4. provenance: where every kind of number comes from ----------
const prov = [
  ["brewer stats (handling/flow/technique/forgiveness)", "lib/brewers.ts", "TEAM_DEFAULT", "TEAM RUBRIC สร้างจากข้อเท็จจริงเชิงออกแบบ ไม่ใช่สเปกผู้ผลิต และทีมยังไม่ได้ชงทดสอบเอง"],
  ["brewer class / method / cups / maxWater / maxDose / paper", "lib/brewers.ts", "TEAM_DEFAULT", "สรุปจาก brewers-database.md §1–§10 (ยังไม่ยืนยันกับผู้ผลิตทุกรุ่น)"],
  ["suggestion algorithm (3 slots)", "lib/brewers.ts suggestBrewers()", "CODE_FORMULA", "lexicographic: A handling สูงสุด · B ใกล้ค่าที่ตอบ · C forgiveness สูงสุด — ไม่ใช่ผลทดสอบ"],
  ["water capacity filter", "CUPS_ML {1:220,2:350,4:600,6:800}", "TEAM_DEFAULT", "1 ถ้วย = 220 ml (1:15 ~15 g) — เป็นสมมติฐานของทีม"],
  ["pour rate band 4–6 g/s", "lib/foundation.ts POUR_RATE", "REPORTED", "Parkee 2026-12-09: beginner–advance ต้องอยู่ใน 4–6 g/s; competition ยังใช้ค่าเดียวกัน (ยังไม่ให้เลข)"],
  ["pour_sec_at_5gps", "added_g / 5", "CODE_FORMULA", "คำนวณจากน้ำที่เติม ÷ กลางช่วง 4–6 — ไม่ได้วัดหน้างาน"],
  ["drain_est_sec", "80 - flow*6, clamp 15–50", "CODE_FORMULA", "ประมาณจาก flow ใน rubric เท่านั้น ไม่มีการชั่งน้ำหนักจริง"],
  ["delivery time (BREW TIMER)", "จาก drain_est_sec", "CODE_FORMULA", "ตัวนับในนาฬิกาเดินตามค่าประมาณนี้ ไม่ใช่ค่าที่เซนเซอร์วัด"],
  ["flowrate on timer", "4–6 (เป้าหมาย)", "REPORTED", "แสดงเป็นเป้าหมาย ไม่ใช่ค่าที่วัดได้ — แอปยังไม่ชั่งน้ำหนักแบบเรียลไทม์"],
  ["recipe level pours (beginner/pro/competition)", "lib/foundation.ts POUR_PLANS", "TEAM_DEFAULT", "โครงสร้าง pours เป็นค่ากลางของทีม ยังรอ Parkee ยืนยัน"],
  ["GX2 timeline (bloom 30s, 0:30/1:00/1:30, จบ 2:00–2:10)", "lib/brewers.ts methodPlan()", "REPORTED_APPROX", "จากคำบอกเล่าของ Parkee (ประมาณ) ยังไม่ได้ชงทดสอบ"],
  ["Mugen 02 timeline (single pour)", "lib/brewers.ts methodPlan()", "TEAM_DEFAULT", "เวลารวมยังยืมจากสูตรกลาง — รอผลเทสของ Parkee"],
  ["material advice", "lib/brewers.ts MATERIAL_ADVICE", "FACT_VERIFIED", "brewers-database.md §1,§6,§7,§8,§9 — วัสดุ = เรื่องความร้อน ไม่ใช่รส"],
  ["material chips note", "lib/brewers.ts MATERIAL_NOTE", "FACT_VERIFIED", "หลักความร้อนของวัสดุ (ceramic เก็บ, metal คายเร็วสุด, plastic ไม่ดูด)"],
  ["material for orea-v4 / orea-z1 / hoop", "(ไม่มี)", "NOT_IN_DATA", "ไม่มีการเดา — แอปจึงไม่แสดงบล็อก MATERIAL"],
  ["champion refs", "lib/champion-refs.json (snapshot จาก pourist.app)", "EXTERNAL_SNAPSHOT", "ดึงตอน build ครั้งเดียว เก็บเฉพาะตัวเลข ไม่ระบุชื่อคน"],
  ["coffee dose / ratio / temp rules", "lib/foundation.ts brew()", "TEAM_DEFAULT", "กฎ if/else ของทีม ยังไม่ผ่านการทดสอบชิม"],
  ["sweet dial-in (GX2)", "lib/brewers.ts dialInSweet()", "REPORTED", "Parkee: หวาน = หยุด ไม่ปรับ (ความหวานอยู่ปลายหน้าต่างเวลา)"],
  ["taste → method bias", "lib/brewers.ts TASTE_FIT", "TEAM_DEFAULT", "จับคู่รส (หวาน/เปรี้ยว/สมดุล) กับวิธีสกัดเชิงหลักการ ไม่ใช่ผลชิมที่วัดแล้ว"],
  ["method timeline per device", "lib/brewers.ts methodPlan()", "TEAM_DEFAULT", "hybrid / pressure / radial / vacuum-siphon มี steps ของตัวเองแล้ว (เดิมยืมสูตรดริป) · เวลายังไม่ผ่านการทดสอบ"],
  ["AeroPress variants (classic / inverted / flow-control)", "lib/brewers.ts variantsOf()", "TEAM_DEFAULT", "มีสูตรย่อยจริง 3 แบบให้เลือก · เวลาแช่/แรงกดยังเป็นค่ากลาง ยังไม่ชงทดสอบ"],
  ["agitation lever (1 ตัวแปรต่ออุปกรณ์)", "lib/brewers.ts AGITATION", "TEAM_DEFAULT", "เลือกให้คุม 1 อย่างต่ออุปกรณ์ (ความสูง/คน/swirl/แรงกด/ท่อ) — เป็นคำอธิบายเชิงคุณภาพ ไม่มีตัวเลขวัด"],
  ["capacity scaling", "lib/brewers.ts fitToBrewer()", "CODE_FORMULA", "อุปกรณ์จุไม่พอ → ลดโดสตาม maxWater/ratio แล้วคำนวณน้ำใหม่ (ตัวเลขเป็นสูตร ไม่ใช่ผลทดสอบ)"],
];
writeFileSync(
  join(outDir, "04-provenance.csv"),
  csv([["item", "where_in_code", "status", "note"], ...prov])
);

// ---------- 6. every device's real timeline (all variants) ----------
const tlRows = [];
for (const b of BREWERS) {
  const base = brew(null, { taste: "balanced", strength: "medium" }, undefined, "pro");
  const fitted = fitToBrewer(base, b);
  const vars = variantsOf(b);
  const list = vars.length ? vars.map((v) => v.id) : [""];
  for (const v of list) {
    const plan = methodPlan(b, fitted.recipe, v || undefined);
    if (!plan) {
      tlRows.push([
        b.id, b.method, v || "-", "PERCOLATION (recipe pours)", "", "", "", fitted.recipe.waterG,
        fitted.scaled ? "scaled" : "full",
      ]);
      continue;
    }
    for (const s of plan.steps) {
      tlRows.push([
        b.id, b.method, v || "-", s.label, s.at, s.to, s.kind, s.g ?? "",
        fitted.scaled ? "scaled" : "full",
      ]);
    }
  }
}
writeFileSync(
  join(outDir, "06-timelines.csv"),
  csv([
    ["device_id", "method", "variant", "step", "from", "to", "kind", "cumulative_g", "capacity"],
    ...tlRows,
  ])
);

// ---------- 7. the one agitation lever we ask the user to hold ----------
const agRows = BREWERS.map((b) => {
  const a = agitationOf(b.id);
  return [b.id, b.method, a?.lever ?? "NOT_IN_DATA", a?.how ?? "", a?.why ?? "", a?.ifChanged ?? ""];
});
writeFileSync(
  join(outDir, "07-agitation.csv"),
  csv([["device_id", "method", "lever", "how", "why", "if_changed"], ...agRows])
);

// ---------- 8. consistency check: does the pour band (4–6 g/s) actually fit the timeline? ----------
const sec = (t) => {
  const [m, s] = String(t).split(":").map((x) => parseInt(x, 10));
  return (m || 0) * 60 + (s || 0);
};
const chk = [];
for (const b of BREWERS) {
  const base = brew(null, { taste: "balanced", strength: "medium" }, undefined, "pro");
  const fitted = fitToBrewer(base, b);
  const vars = variantsOf(b);
  for (const v of vars.length ? vars.map((x) => x.id) : [""]) {
    const plan = methodPlan(b, fitted.recipe, v || undefined);
    if (!plan) continue;
    let prev = 0;
    for (const s of plan.steps) {
      if (s.kind !== "pour" || typeof s.g !== "number") continue;
      const added = s.g - prev;
      prev = s.g;
      const dur = Math.max(1, sec(s.to) - sec(s.at));
      const pourSec = added / 5; // midpoint of the 4–6 g/s band
      const rate = added / dur;
      // A bloom / fill step also contains rest time, so a rate below 4 g/s is
      // expected there. The only real contradiction is a step too short to pour
      // its own water at 5 g/s.
      const fits = pourSec <= dur ? "OK" : "STEP_TOO_SHORT";
      chk.push([
        b.id,
        b.method,
        v || "-",
        s.label,
        added,
        dur,
        pourSec.toFixed(0),
        rate.toFixed(2),
        rate > POUR_RATE.pro.max ? "OVER_6" : rate < POUR_RATE.pro.min ? "under_4" : "in_4_6",
        fits,
      ]);
    }
  }
}
writeFileSync(
  join(outDir, "08-timeline-check.csv"),
  csv([
    [
      "device_id",
      "method",
      "variant",
      "step",
      "water_added_g",
      "step_sec",
      "pour_sec_at_5gps",
      "implied_gps_whole_step",
      "band",
      "fits",
    ],
    ...chk,
  ])
);

console.log("wrote audit/01-suggestions.csv", sug.length, "rows");
console.log("wrote audit/02-brewers.csv", brewerRows.length, "rows");
console.log("wrote audit/03-plans.csv", planRows.length, "rows");
console.log("wrote audit/04-provenance.csv", prov.length, "rows");
console.log("never suggested:", BREWERS.filter((b) => !appear.get(b.id)).map((b) => b.id).join(", ") || "none");
