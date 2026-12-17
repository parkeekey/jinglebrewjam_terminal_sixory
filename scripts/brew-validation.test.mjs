/* 1.03b — Brew validation regression tests (10 required cases).
   Run: node scripts/brew-validation.test.mjs  (via jiti runtime import) */
import { createJiti } from "jiti";

const jiti = createJiti(import.meta.url);
const V = await jiti.import("../lib/brew-validation.ts");

const {
  validateBrewPlan,
  validatePercolationRecipe,
  validatePlanSteps,
  splitPourAndRest,
  methodProfileOf,
  DEFAULT_BREW_VALIDATION_CONFIG,
  paceNoteOf,
  pourTechniqueOf,
  shouldReduceSwirl,
} = V;
const { agitationOf } = await jiti.import("../lib/brewers.ts");

let pass = 0;
let fail = 0;
function check(name, actual, expected, extra = "") {
  const ok = actual === expected;
  if (ok) {
    pass++;
    console.log(`[OK] ${name}${extra ? ` — ${extra}` : ""}`);
  } else {
    fail++;
    console.log(`[FAIL] ${name} — expected ${expected}, got ${actual}${extra ? ` — ${extra}` : ""}`);
  }
}
function codes(r) {
  return r.reasons.map((x) => x.code).join(",");
}

function recipe(overrides = {}) {
  return {
    doseG: 12,
    waterG: 200,
    ratio: 16.7,
    tempC: 93,
    grind: "medium-fine",
    clicks: "18–20",
    bloom: "30 g / 40 s",
    pours: [
      { at: "0:45", toG: "90 g" },
      { at: "1:20", toG: "150 g" },
      { at: "1:55", toG: "200 g" },
    ],
    total: "2:45–3:00",
    ...overrides,
  };
}

function manualStep(step) {
  return {
    label: "BLOOM",
    kind: "bloom",
    addedG: 30,
    waterG: 30,
    startSec: 0,
    endSec: step.durationSec,
    durationSec: step.durationSec,
    pourDurationSec: step.pourDurationSec,
    restDurationSec: step.durationSec - step.pourDurationSec,
  };
}

// 1. น้ำ 30 ml / 20 วินาที → flow 1.5 g/s ต่ำกว่า 2.0 → INVALID
{
  const r = validateBrewPlan({
    steps: [manualStep({ durationSec: 20, pourDurationSec: 20 }), {
      label: "DONE", kind: "done", startSec: 20, endSec: 20, durationSec: 0, waterG: 30, addedG: 0,
    }],
    targetWaterG: 30,
    method: "percolation",
  });
  check("1. 30ml/20s INVALID", r.status, "INVALID", codes(r));
  check("1. reason FLOW_TOO_SLOW_IMPOSSIBLE", r.reasons.some((x) => x.code === "FLOW_TOO_SLOW_IMPOSSIBLE"), true);
}

// 2. น้ำ 100 ml / 10 วินาที → 10 g/s เป็นไปได้ แต่อยู่นอกช่วงแนะนำ → REVIEW
{
  const r = validateBrewPlan({
    steps: [{ label: "POUR", kind: "pour", addedG: 100, waterG: 100, startSec: 0, endSec: 10, durationSec: 10, pourDurationSec: 10, restDurationSec: 0 }, {
      label: "DONE", kind: "done", startSec: 10, endSec: 10, durationSec: 0, waterG: 100, addedG: 0,
    }],
    targetWaterG: 100,
    method: "percolation",
  });
  check("2. 100ml/10s REVIEW (flow 10 g/s physical but hard)", r.status, "REVIEW", codes(r));
}

// 3. เวลาติดลบ → INVALID
{
  const r = validateBrewPlan({
    steps: [{ label: "POUR", kind: "pour", addedG: 30, waterG: 30, startSec: -5, endSec: 5, durationSec: 10, pourDurationSec: 8, restDurationSec: 2 }, {
      label: "DONE", kind: "done", startSec: 5, endSec: 5, durationSec: 0, waterG: 30, addedG: 0,
    }],
    targetWaterG: 30,
    method: "percolation",
  });
  check("3. negative time INVALID", r.status, "INVALID", codes(r));
}

// 4. เวลาเป็นศูนย์ → INVALID
{
  const r = validateBrewPlan({
    steps: [{ label: "POUR", kind: "pour", addedG: 30, waterG: 30, startSec: 0, endSec: 0, durationSec: 0, pourDurationSec: 0, restDurationSec: 0 }],
    targetWaterG: 30,
    method: "percolation",
  });
  check("4. zero time INVALID", r.status, "INVALID", codes(r));
}

// 5. ไม่มีข้อมูลปริมาณน้ำ → INVALID
{
  const r = validateBrewPlan({
    steps: [{ label: "POUR", kind: "pour", addedG: 0, waterG: undefined, startSec: 0, endSec: 10, durationSec: 10, pourDurationSec: 0 }],
    targetWaterG: 30,
    method: "percolation",
  });
  check("5. missing water INVALID", r.status, "INVALID", codes(r));
}

// 6. ปริมาณน้ำรวมไม่ตรงกับสูตร → INVALID
{
  const r = validatePercolationRecipe(recipe({ waterG: 250, pours: [{ at: "0:45", toG: "90 g" }, { at: "1:20", toG: "150 g" }, { at: "1:55", toG: "200 g" }] }), "percolation");
  check("6. water total mismatch INVALID", r.status, "INVALID", codes(r));
}

// 7. ช่วงเวลาการเทน้ำทับซ้อนกัน → INVALID
{
  const r = validateBrewPlan({
    steps: [
      { label: "P1", kind: "pour", addedG: 30, waterG: 30, startSec: 0, endSec: 10, durationSec: 10, pourDurationSec: 6 },
      { label: "P2", kind: "pour", addedG: 60, waterG: 90, startSec: 8, endSec: 20, durationSec: 12, pourDurationSec: 12 },
      { label: "DONE", kind: "done", startSec: 20, endSec: 20, durationSec: 0, waterG: 90, addedG: 0 },
    ],
    targetWaterG: 90,
    method: "percolation",
  });
  check("7. overlapping pours INVALID", r.status, "INVALID", codes(r));
}

// 8. Drawdown ขัดแย้งกับช่วงเวลา (pour ยาวกว่าหน้าต่าง) → INVALID
{
  const r = validateBrewPlan({
    steps: [
      { label: "P", kind: "pour", addedG: 30, waterG: 30, startSec: 0, endSec: 3, durationSec: 3, pourDurationSec: 8, restDurationSec: -5 },
      { label: "DONE", kind: "done", startSec: 3, endSec: 3, durationSec: 0, waterG: 30, addedG: 0 },
    ],
    targetWaterG: 30,
    method: "percolation",
  });
  check("8. drawdown/pour-window conflict INVALID", r.status, "INVALID", codes(r));
}

// 9. สูตร V60 ที่ลำดับเวลาถูกต้อง → VALID
{
  const r = validatePercolationRecipe(recipe(), "percolation");
  check("9. valid V60 recipe", r.status, "VALID", `${codes(r)} | bloom ${r.steps[0].pourDurationSec}s @ ${r.steps[0].flowRateGps?.toFixed(2)} g/s`);
}

// 10. สูตร AeroPress ที่ลำดับเวลาถูกต้อง → VALID (ไม่ใช้ drawdown แบบ V60)
{
  const r = validatePlanSteps([
    { at: "0:00", to: "0:50", label: "FILL", kind: "pour", g: 200 },
    { at: "0:50", to: "1:00", label: "STIR", kind: "stir" },
    { at: "1:00", to: "1:50", label: "STEEP", kind: "wait" },
    { at: "1:50", to: "2:20", label: "PRESS", kind: "press" },
    { at: "2:20", to: "2:35", label: "DONE", kind: "done", g: 200 },
  ], 200, "pressure");
  check("10. valid AeroPress", r.status, "VALID", `${codes(r)} | profile ${methodProfileOf("pressure")}`);
}

// extra: human bloom split check (30g -> 8s @ 3.75 g/s, rest preserved)
{
  const s = splitPourAndRest(30, 45, "bloom", DEFAULT_BREW_VALIDATION_CONFIG);
  check("extra. 30g bloom split = 8s pour", s.pourDurationSec, 8, `${s.flowRateGps?.toFixed(2)} g/s, rest ${s.restDurationSec}s`);
}

// extra: สูตรระบุเองต้องถูกคำนวณตามนั้น (ไม่บังคับ 3.75 g/s)
{
  const declared = recipe({
    bloom: "30 g / 20 s",
    bloomDeliverySec: 20,
    pours: [
      { at: "0:45", toG: "90 g", deliverySec: 15 },
      { at: "1:20", toG: "150 g", flowGps: 12 },
      { at: "1:55", toG: "200 g" },
    ],
  });
  const r = validatePercolationRecipe(declared, "percolation");
  check("extra. declared 30g/20s honored", r.steps[0].pourDurationSec, 20, `${r.steps[0].flowRateGps?.toFixed(2)} g/s`);
  check("extra. declared pour 15s honored", r.steps[1].pourDurationSec, 15);
  check("extra. declared 60g @12g/s -> 5s", r.steps[2].pourDurationSec, 5);
}

// extra: pace map — ครบทุกครั้ง: สูงหัวกา · แรงวน · เร็ววน POUR; CENTER เฉพาะเมื่อสูตรลด turbulence
{
  const note = (flow, opts = {}) =>
    paceNoteOf(pourTechniqueOf({ flowRateGps: flow }, { reduceSwirl: false, ...opts }))?.text ?? "";
  // ตัวอย่างของพี่: สูตรปกติไม่มี CENTER · สูตรลด turbulence มี CENTER
  check(
    "extra. ตัวอย่างพี่ LOW HARD FAST POUR",
    paceNoteOf({ height: "LOW", swirlForce: "HARD", swirlSpeed: "FAST" })?.text,
    "LOW HARD FAST POUR"
  );
  check(
    "extra. ตัวอย่างพี่ HIGH MEDIUM CENTER SLOW POUR",
    paceNoteOf({ height: "HIGH", swirlForce: "MEDIUM", position: "CENTER", swirlSpeed: "SLOW" })?.text,
    "HIGH MEDIUM CENTER SLOW POUR"
  );
  // อัตราเทของขั้น (น้ำ ÷ เวลาเท) เป็นตัวกำหนด
  check("extra. เทเร็ว 12 g/s", note(12), "LOW HARD FAST POUR");
  check("extra. เทช้า 2 g/s", note(2), "HIGH MEDIUM SLOW POUR");
  check("extra. เทกลาง 5 g/s", note(5), "PAR MEDIUM STEADY POUR");
  check("extra. ไม่รู้อัตราเท = กลาง", note(undefined), "PAR MEDIUM STEADY POUR");
  check(
    "extra. เกณฑ์อัตราเท ปรับได้",
    pourTechniqueOf({ flowRateGps: 5 }, { reduceSwirl: false }, { ...DEFAULT_BREW_VALIDATION_CONFIG, heightFastAboveGps: 4 }).height,
    "LOW"
  );
  // กฎเดิมใน sensory: harsh (ลดการคน/เทวน) + astringent (เทนุ่มลง)
  check("extra. sensory harsh/astringent -> ลดการวน", shouldReduceSwirl(["harsh"]) && shouldReduceSwirl(["astringent"]), true);
  check("extra. รสอื่นไม่แตะการวน", shouldReduceSwirl(["bitter", "sour"]), false);
  // CENTER ใส่เฉพาะเมื่อสูตรลด turbulence — ไม่ใส่ทุกอุปกรณ์
  check("extra. สูตรปกติไม่ใส่ CENTER ทุกกรณี", [12, 5, 2, undefined].every((f) => !note(f).includes("CENTER")), true);
  check("extra. ลด turbulence = EASY + CENTER + SLOW", note(5, { reduceSwirl: true }), "PAR EASY CENTER SLOW POUR");
  // อุปกรณ์ที่ lever ระบุว่าเทไม่ใช่กลาง (Hoop) ไม่ใส่ CENTER แม้ลด turbulence
  check("extra. Hoop lever = เทรางรอบนอก", agitationOf("hoop")?.pace?.noCenter, true);
  check("extra. Hoop ไม่ใส่ CENTER แม้ลด turbulence", note(5, { reduceSwirl: true, noCenter: true }), "PAR EASY SLOW POUR");
  // เส้นทางจริงของหน้า timer
  const steps = validatePercolationRecipe(recipe(), "percolation").steps.filter((s) => (s.addedG ?? 0) > 0);
  check(
    "extra. สูตร default ทุกขั้นครบ 3 ช่อง ไม่มี CENTER",
    steps.every((s) => /^(\w+ ){3}POUR$/.test(note(s.flowRateGps))),
    true
  );
  check("extra. สูตร default ขั้นแรก", note(steps[0].flowRateGps), "PAR MEDIUM STEADY POUR");
  check(
    "extra. สูตร default + ฝืด/โคลน",
    paceNoteOf(pourTechniqueOf(steps[0], { reduceSwirl: shouldReduceSwirl(["harsh"]) }))?.text,
    "PAR EASY CENTER SLOW POUR"
  );
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
