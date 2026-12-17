// probe: pace map ที่หน้า timer จะโชว์อะไรบ้าง — run: node scripts/pace-map.probe.mjs
import { createJiti } from "jiti";
const jiti = createJiti(import.meta.url);
const V = await jiti.import("../lib/brew-validation.ts");
const B = await jiti.import("../lib/brewers.ts");
const { paceNoteOf, pourTechniqueOf, shouldReduceSwirl, validatePercolationRecipe } = V;

const recipe = {
  doseG: 12, waterG: 200, ratio: 16.7, tempC: 93, grind: "medium-fine", clicks: "18-20",
  bloom: "30 g / 40 s",
  pours: [{ at: "0:45", toG: "90 g" }, { at: "1:20", toG: "150 g" }, { at: "1:55", toG: "200 g" }],
  total: "2:45-3:00",
};
const declared = {
  ...recipe,
  pours: [{ at: "0:45", toG: "90 g", flowGps: 12 }, { at: "1:20", toG: "150 g", flowGps: 2 }, { at: "1:55", toG: "200 g" }],
};

function show(title, rec, brewerId, tastes) {
  const reduceSwirl = shouldReduceSwirl(tastes);
  const noCenter = B.agitationOf(brewerId)?.pace?.noCenter ?? false;
  console.log(`\n${title}  [${brewerId ?? "ไม่เลือกอุปกรณ์"} · ${tastes.join("+") || "รสปกติ"}]`);
  for (const s of validatePercolationRecipe(rec, "percolation").steps) {
    if (!(s.addedG > 0)) continue; // หน้า timer โชว์ pace เฉพาะขั้นที่มีการเทน้ำ
    console.log(`   ${s.label.padEnd(12)} ${s.flowRateGps?.toFixed(2) ?? "-"} g/s -> ${paceNoteOf(pourTechniqueOf(s, { reduceSwirl, noCenter }))?.text}`);
  }
}

show("A) สูตร default (ไม่ใส่ CENTER)", recipe, "v60-02", []);
show("B) สูตร default + ฝืด/โคลน (จงใจลด turbulence → ใส่ CENTER)", recipe, "v60-02", ["harsh"]);
show("C) สูตรที่ระบุอัตราเทเอง (12 g/s, 2 g/s)", declared, "v60-02", []);
show("D) ไม่เลือกอุปกรณ์", recipe, null, []);
show("E) Hoop + ฝืด/โคลน (เทรางรอบนอก → ไม่ใส่ CENTER)", recipe, "hoop", ["harsh"]);
