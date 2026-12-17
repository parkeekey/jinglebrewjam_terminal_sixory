import type { Recipe } from "./foundation";
import type { BrewMethod } from "./brewers";
import type { BadTasteId } from "./sensory";
import rules from "./brew-rules.json";

export type BrewMethodProfile = "percolation" | "immersion" | "hybrid";

export type ValidationStatus = "VALID" | "REVIEW" | "INVALID";

export type ValidationReason = {
  code: string;
  level: ValidationStatus;
  message: string;
};

export type StepKind = "bloom" | "pour" | "wait" | "stir" | "press" | "release" | "done" | "other";

export type NormalizedStep = {
  label: string;
  kind: StepKind;
  waterG?: number; // cumulative water at end of step
  addedG?: number; // water added during this step
  startSec: number;
  endSec: number;
  durationSec: number;
  pourDurationSec?: number; // actual pouring time (excluding rest)
  restDurationSec?: number; // rest/wait inside same window
  flowRateGps?: number; // addedG / pourDurationSec
  /** true เฉพาะเมื่อสูตรระบุเวลาเท/อัตราเทมาจริง — false = ค่าที่โค้ดเดาขึ้นมา */
  flowDeclared?: boolean;
};

export type BrewValidationConfig = {
  physicalFlowMinGps: number; // human/kettle minimum controllable pour
  physicalFlowMaxGps: number; // human/kettle maximum (Stagg Pro)
  recommendedFlowMinGps: number;
  recommendedFlowMaxGps: number;
  bloomPourRecommendedMinGps: number;
  bloomPourRecommendedMaxGps: number;
  /**
   * pace map — เกณฑ์อัตราเทของขั้น น้ำ ÷ เวลาเท (Parkee, 2026-12-16):
   * ช้ากว่า heightSlowBelowGps → ความสูง HIGH / เร็ววน SLOW · เร็วกว่า heightFastAboveGps → LOW / FAST · ระหว่างนั้น → PAR / STEADY
   * TEAM DEFAULT ตามช่วงแนะนำ — รอพี่ให้เลขจริง
   */
  heightSlowBelowGps: number;
  heightFastAboveGps: number;
  waterToleranceG: number;
  waterTolerancePct: number;
  maxStepOverlapSec: number;
};

// ค่าทั้งหมดอ่านจาก lib/brew-rules.json — แก้ไฟล์นั้นไฟล์เดียว (Parkee / AI ตัวอื่น)
// Parkee scope (2026-12-16, REPORTED): Fellow Stagg Pro max 15-17 g/s; slowest controllable ~2.0 g/s.
export const DEFAULT_BREW_VALIDATION_CONFIG: BrewValidationConfig = {
  ...rules.validation,
  heightSlowBelowGps: rules.pace.heightSlowBelowGps,
  heightFastAboveGps: rules.pace.heightFastAboveGps,
};

export type BrewValidationResult = {
  status: ValidationStatus;
  reasons: ValidationReason[];
  steps: NormalizedStep[];
  totalWaterG: number;
  targetWaterG: number;
  totalDurationSec: number;
  profile: BrewMethodProfile;
  config: BrewValidationConfig;
};

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function methodProfileOf(method: BrewMethod | null | undefined): BrewMethodProfile {
  if (method === "hybrid") return "hybrid";
  if (method === "pressure" || method === "radial") return "immersion";
  // vacuum-siphon treated as percolation-like pouring in this app model
  return "percolation";
}

export function parseClockToSec(v: string): number {
  const m = v.trim().match(/^(\d+):(\d{1,2})$/);
  if (!m) return Number.NaN;
  const min = Number(m[1]);
  const sec = Number(m[2]);
  if (!Number.isFinite(min) || !Number.isFinite(sec)) return Number.NaN;
  return min * 60 + sec;
}

export function parseTotalWindowSec(total: string): { startSec: number; endSec: number } | null {
  const parts = total.split(/[–-]/).map((x) => x.trim()).filter(Boolean);
  if (parts.length === 0) return null;
  const a = parseClockToSec(parts[0]);
  const b = parseClockToSec(parts[1] ?? parts[0]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  return { startSec: a, endSec: b };
}

function parseBloom(bloom: string): { bloomG: number | null; bloomSec: number | null } {
  const g = bloom.match(/(\d+(?:\.\d+)?)\s*g/i);
  const s = bloom.match(/\/\s*(\d+(?:\.\d+)?)\s*s/i) ?? bloom.match(/(\d+(?:\.\d+)?)\s*s/i);
  return {
    bloomG: g ? Number(g[1]) : null,
    bloomSec: s ? Number(s[1]) : null,
  };
}

function pushReason(reasons: ValidationReason[], reason: ValidationReason) {
  reasons.push(reason);
}

function mergeStatus(reasons: ValidationReason[]): ValidationStatus {
  if (reasons.some((r) => r.level === "INVALID")) return "INVALID";
  if (reasons.some((r) => r.level === "REVIEW")) return "REVIEW";
  return "VALID";
}

export function recommendPourDurationSec(
  addedG: number,
  kind: StepKind,
  config: BrewValidationConfig = DEFAULT_BREW_VALIDATION_CONFIG
): number {
  if (addedG <= 0) return 0;
  const minRate = kind === "bloom" ? config.bloomPourRecommendedMinGps : config.recommendedFlowMinGps;
  const maxRate = kind === "bloom" ? config.bloomPourRecommendedMaxGps : config.recommendedFlowMaxGps;
  // อัตราเทที่ตัวสร้างสูตรใช้วางแผน — อ่านจาก lib/brew-rules.json (pourPlanner)
  const preferredRate =
    kind === "bloom" ? rules.pourPlanner.bloomPreferredRateGps : rules.pourPlanner.pourPreferredRateGps;
  const sec = addedG / preferredRate;
  const minSec = addedG / Math.min(config.physicalFlowMaxGps, maxRate);
  const maxSec = addedG / Math.max(config.physicalFlowMinGps, minRate);
  return Math.round(clamp(sec, minSec, maxSec));
}

export function splitPourAndRest(
  addedG: number,
  windowSec: number,
  kind: StepKind,
  config: BrewValidationConfig = DEFAULT_BREW_VALIDATION_CONFIG
): { pourDurationSec: number; restDurationSec: number; flowRateGps: number | null } {
  if (addedG <= 0) {
    const rest = Math.max(0, windowSec);
    return { pourDurationSec: 0, restDurationSec: rest, flowRateGps: null };
  }
  const minPour = Math.max(1, Math.ceil(addedG / config.physicalFlowMaxGps));
  const maxPour = Math.max(minPour, Math.floor(addedG / config.physicalFlowMinGps));
  let pour = recommendPourDurationSec(addedG, kind, config);
  pour = clamp(pour, minPour, maxPour);
  // Keep at least 1s rest when the window allows it (bloom/rest semantics).
  if (windowSec > minPour + 1) {
    pour = Math.min(pour, Math.max(minPour, Math.floor(windowSec - 1)));
  } else {
    pour = Math.min(pour, Math.max(1, Math.floor(windowSec)));
  }
  const rest = Math.max(0, Math.round(windowSec - pour));
  const flowRateGps = pour > 0 ? addedG / pour : null;
  return { pourDurationSec: pour, restDurationSec: rest, flowRateGps };
}

export function normalizePercolationRecipe(
  recipe: Recipe,
  config: BrewValidationConfig = DEFAULT_BREW_VALIDATION_CONFIG
): NormalizedStep[] {
  const totalWindow = parseTotalWindowSec(recipe.total);
  const pourEnd = totalWindow?.startSec ?? parseClockToSec(recipe.pours[recipe.pours.length - 1]?.at ?? "2:45");
  const doneEnd = totalWindow?.endSec ?? pourEnd;
  const bloomParsed = parseBloom(recipe.bloom);
  const bloomG = bloomParsed.bloomG ?? Math.round(recipe.doseG * 2.5);
  const bloomWindowEnd = parseClockToSec(recipe.pours[0]?.at ?? "0:45");
  const steps: NormalizedStep[] = [];

  const bloomWindowSec = Math.max(0, (Number.isFinite(bloomWindowEnd) ? bloomWindowEnd : 45) - 0);
  // ถ้าสูตรระบุเวลาเท/อัตราเทมา → ใช้ค่านั้นตรง ๆ (อย่า fix เป็น 3.75 g/s)
  const declaredBloomPourSec = typeof recipe.bloomDeliverySec === "number" && recipe.bloomDeliverySec > 0
    ? recipe.bloomDeliverySec
    : typeof recipe.bloomFlowGps === "number" && recipe.bloomFlowGps > 0
      ? bloomG / recipe.bloomFlowGps
      : null;
  const bloomSplit = declaredBloomPourSec != null
    ? {
        pourDurationSec: Math.round(declaredBloomPourSec),
        restDurationSec: Math.max(0, Math.round(bloomWindowSec - declaredBloomPourSec)),
        flowRateGps: bloomG / declaredBloomPourSec,
      }
    : splitPourAndRest(bloomG, bloomWindowSec, "bloom", config);
  steps.push({
    label: "BLOOM",
    kind: "bloom",
    waterG: bloomG,
    addedG: bloomG,
    startSec: 0,
    endSec: Number.isFinite(bloomWindowEnd) ? bloomWindowEnd : bloomWindowSec,
    durationSec: bloomWindowSec,
    pourDurationSec: bloomSplit.pourDurationSec,
    restDurationSec: bloomSplit.restDurationSec,
    flowRateGps: bloomSplit.flowRateGps ?? undefined,
    flowDeclared: declaredBloomPourSec != null,
  });

  let prevWater = bloomG;
  for (let i = 0; i < recipe.pours.length; i++) {
    const p = recipe.pours[i];
    const startSec = parseClockToSec(p.at);
    const nextStart = i + 1 < recipe.pours.length ? parseClockToSec(recipe.pours[i + 1].at) : pourEnd;
    const endSec = Number.isFinite(nextStart) ? nextStart : startSec;
    const waterG = Number(String(p.toG).replace(/[^0-9.]/g, ""));
    const addedG = Math.max(0, (Number.isFinite(waterG) ? waterG : prevWater) - prevWater);
    const durationSec = Math.max(0, (Number.isFinite(endSec) ? endSec : 0) - (Number.isFinite(startSec) ? startSec : 0));
    const declaredPourSec = typeof p.deliverySec === "number" && p.deliverySec > 0
      ? p.deliverySec
      : typeof p.flowGps === "number" && p.flowGps > 0
        ? addedG / p.flowGps
        : null;
    const split = declaredPourSec != null
      ? {
          pourDurationSec: Math.round(declaredPourSec),
          restDurationSec: Math.max(0, Math.round(durationSec - declaredPourSec)),
          flowRateGps: addedG / declaredPourSec,
        }
      : splitPourAndRest(addedG, durationSec, "pour", config);
    steps.push({
      label: i === recipe.pours.length - 1 ? "FINAL POUR" : `POUR ${i + 1}`,
      kind: "pour",
      waterG: Number.isFinite(waterG) ? waterG : prevWater,
      addedG,
      startSec: Number.isFinite(startSec) ? startSec : 0,
      endSec: Number.isFinite(endSec) ? endSec : (Number.isFinite(startSec) ? startSec : 0),
      durationSec,
      pourDurationSec: split.pourDurationSec,
      restDurationSec: split.restDurationSec,
      flowRateGps: split.flowRateGps ?? undefined,
      flowDeclared: declaredPourSec != null,
    });
    prevWater = Number.isFinite(waterG) ? waterG : prevWater;
  }

  const finalStart = Number.isFinite(pourEnd) ? pourEnd : (steps[steps.length - 1]?.endSec ?? 0);
  const finalEnd = Number.isFinite(doneEnd) ? doneEnd : finalStart;
  steps.push({
    label: "จบกระบวนการ",
    kind: "done",
    // Must reflect poured water, not the target — otherwise a mismatch is masked.
    waterG: prevWater,
    addedG: 0,
    startSec: finalStart,
    endSec: finalEnd,
    durationSec: Math.max(0, finalEnd - finalStart),
    pourDurationSec: 0,
    restDurationSec: Math.max(0, finalEnd - finalStart),
  });

  return steps;
}

export type PlanStepLike = {
  at: string;
  to: string;
  label: string;
  kind: string;
  g?: number;
  /** ถ้าระบุ → ใช้เวลาเทน้ำเข้า/อัตราเทจากสูตรตรง ๆ */
  deliverySec?: number;
  flowGps?: number;
};

export function normalizePlanSteps(
  planSteps: PlanStepLike[],
  targetWaterG: number,
  config: BrewValidationConfig = DEFAULT_BREW_VALIDATION_CONFIG
): NormalizedStep[] {
  let prevWater = 0;
  return planSteps.map((s) => {
    const startSec = parseClockToSec(s.at);
    const endSec = parseClockToSec(s.to);
    const durationSec = Math.max(0, (Number.isFinite(endSec) ? endSec : 0) - (Number.isFinite(startSec) ? startSec : 0));
    const waterG = typeof s.g === "number" ? s.g : prevWater;
    const addedG = Math.max(0, waterG - prevWater);
    const kind = (s.kind as StepKind) ?? "other";
    const isPourLike = (kind === "pour" || kind === "bloom") && addedG > 0;
    const declaredSec = typeof s.deliverySec === "number" && s.deliverySec > 0
      ? s.deliverySec
      : typeof s.flowGps === "number" && s.flowGps > 0
        ? addedG / s.flowGps
        : null;
    const split = isPourLike && declaredSec != null
      ? { pourDurationSec: Math.round(declaredSec), restDurationSec: Math.max(0, durationSec - declaredSec), flowRateGps: addedG / declaredSec }
      : isPourLike
        ? splitPourAndRest(addedG, durationSec, kind === "bloom" ? "bloom" : "pour", config)
        : { pourDurationSec: 0, restDurationSec: durationSec, flowRateGps: null as number | null };
    prevWater = waterG;
    return {
      label: s.label,
      kind,
      waterG: typeof s.g === "number" ? s.g : undefined,
      addedG: isPourLike ? addedG : 0,
      startSec: Number.isFinite(startSec) ? startSec : 0,
      endSec: Number.isFinite(endSec) ? endSec : 0,
      durationSec,
      pourDurationSec: split.pourDurationSec,
      restDurationSec: split.restDurationSec,
      flowRateGps: split.flowRateGps ?? undefined,
      flowDeclared: declaredSec != null,
    };
  }).map((s) => {
    if (s.kind === "done" && s.waterG == null) return { ...s, waterG: targetWaterG };
    return s;
  });
}

export function validateBrewPlan(input: {
  steps: NormalizedStep[];
  targetWaterG: number;
  method: BrewMethod | null | undefined;
  config?: Partial<BrewValidationConfig>;
}): BrewValidationResult {
  const config = { ...DEFAULT_BREW_VALIDATION_CONFIG, ...(input.config ?? {}) };
  const reasons: ValidationReason[] = [];
  const steps = input.steps;
  const profile = methodProfileOf(input.method);

  if (steps.length === 0) {
    pushReason(reasons, { code: "NO_STEPS", level: "INVALID", message: "ไม่มีขั้นตอนการชงให้ตรวจสอบ" });
  }

  let prevEnd = -1;
  let totalWaterG = 0;
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    if (!Number.isFinite(s.startSec) || !Number.isFinite(s.endSec) || !Number.isFinite(s.durationSec)) {
      pushReason(reasons, { code: "TIME_NAN", level: "INVALID", message: `${s.label}: เวลาไม่ถูกต้อง (NaN)` });
    }
    if (s.durationSec < 0 || s.startSec < 0 || s.endSec < 0) {
      pushReason(reasons, { code: "TIME_NEGATIVE", level: "INVALID", message: `${s.label}: มีเวลาติดลบ` });
    }
    if (s.endSec < s.startSec - config.maxStepOverlapSec) {
      pushReason(reasons, { code: "TIME_REVERSED", level: "INVALID", message: `${s.label}: เวลาจบอยู่ก่อนเวลาเริ่ม` });
    }
    if (prevEnd >= 0 && s.startSec < prevEnd - config.maxStepOverlapSec) {
      pushReason(reasons, { code: "TIME_OVERLAP", level: "INVALID", message: `${s.label}: ช่วงเวลาทับซ้อนกับขั้นก่อนหน้า` });
    }
    if (s.startSec > prevEnd + 0.6 && prevEnd >= 0) {
      // Gap can be intentional in some methods; flag for review.
      pushReason(reasons, { code: "TIME_GAP", level: "REVIEW", message: `${s.label}: มีช่องว่างเวลาจากขั้นก่อนหน้า (${Math.round((s.startSec - prevEnd) * 10) / 10}s)` });
    }
    prevEnd = s.endSec;

    const addedG = s.addedG ?? 0;
    if (addedG < 0) {
      pushReason(reasons, { code: "WATER_NEGATIVE", level: "INVALID", message: `${s.label}: ปริมาณน้ำติดลบ` });
    }
    if ((s.kind === "pour" || s.kind === "bloom") && addedG <= 0) {
      pushReason(reasons, { code: "WATER_MISSING", level: "INVALID", message: `${s.label}: ขั้นเทน้ำแต่ไม่มีปริมาณน้ำ` });
    }
    if ((s.kind === "pour" || s.kind === "bloom") && (s.pourDurationSec == null || s.pourDurationSec <= 0)) {
      pushReason(reasons, { code: "POUR_DURATION_MISSING", level: "INVALID", message: `${s.label}: ไม่มีเวลาเทน้ำจริง` });
    }

    if ((s.kind === "pour" || s.kind === "bloom") && addedG > 0 && s.pourDurationSec && s.pourDurationSec > 0) {
      const flow = addedG / s.pourDurationSec;
      if (flow < config.physicalFlowMinGps) {
        pushReason(reasons, {
          code: "FLOW_TOO_SLOW_IMPOSSIBLE",
          level: "INVALID",
          message: `${s.label}: อัตราเท ${flow.toFixed(2)} g/s ช้ากว่าที่มนุษย์ทำได้จริง (< ${config.physicalFlowMinGps} g/s)`,
        });
      } else if (flow > config.physicalFlowMaxGps) {
        pushReason(reasons, {
          code: "FLOW_TOO_FAST_IMPOSSIBLE",
          level: "INVALID",
          message: `${s.label}: อัตราเท ${flow.toFixed(2)} g/s เร็วเกินขีดกายภาพ (> ${config.physicalFlowMaxGps} g/s, Stagg Pro)`,
        });
      } else {
        const recMin = s.kind === "bloom" ? config.bloomPourRecommendedMinGps : config.recommendedFlowMinGps;
        const recMax = s.kind === "bloom" ? config.bloomPourRecommendedMaxGps : config.recommendedFlowMaxGps;
        if (flow < recMin || flow > recMax) {
          pushReason(reasons, {
            code: "FLOW_OUT_OF_RECOMMENDED_RANGE",
            level: "REVIEW",
            message: `${s.label}: อัตราเท ${flow.toFixed(2)} g/s ทำได้ แต่คุมยาก (แนะนำ ${recMin}-${recMax} g/s)`,
          });
        }
      }
      if (s.pourDurationSec - s.durationSec > 0.01) {
        pushReason(reasons, {
          code: "POUR_LONGER_THAN_WINDOW",
          level: "INVALID",
          message: `${s.label}: เวลาเท (${s.pourDurationSec}s) ยาวกว่าช่วงเวลาที่กำหนด (${s.durationSec}s)`,
        });
      }
    }

    // Method-specific sanity (do not apply V60 drawdown assumptions to immersion/pressure)
    if (profile === "immersion" && s.kind === "wait" && s.durationSec <= 0) {
      pushReason(reasons, { code: "IMMERSION_WAIT_INVALID", level: "INVALID", message: `${s.label}: ระยะเวลาแช่ไม่ถูกต้อง` });
    }
    if (profile === "percolation" && s.kind === "done" && s.durationSec < 0) {
      pushReason(reasons, { code: "DRAWDOWN_NEGATIVE", level: "INVALID", message: `${s.label}: drawdown ติดลบ` });
    }

    if (typeof s.waterG === "number" && Number.isFinite(s.waterG)) {
      totalWaterG = Math.max(totalWaterG, s.waterG);
    } else {
      totalWaterG += addedG;
    }
  }

  const target = input.targetWaterG;
  if (!Number.isFinite(target) || target <= 0) {
    pushReason(reasons, { code: "TARGET_WATER_INVALID", level: "INVALID", message: "ปริมาณน้ำเป้าหมายไม่ถูกต้อง" });
  } else {
    const tol = Math.max(config.waterToleranceG, target * config.waterTolerancePct);
    const diff = Math.abs(totalWaterG - target);
    if (diff > tol) {
      pushReason(reasons, {
        code: "WATER_TOTAL_MISMATCH",
        level: "INVALID",
        message: `ปริมาณน้ำรวม ${Math.round(totalWaterG)} g ไม่ตรงเป้าหมาย ${Math.round(target)} g (คลาด ${diff.toFixed(1)} g)`,
      });
    }
  }

  const totalDurationSec = steps.length > 0 ? Math.max(0, steps[steps.length - 1].endSec - steps[0].startSec) : 0;
  if (totalDurationSec <= 0) {
    pushReason(reasons, { code: "TOTAL_TIME_INVALID", level: "INVALID", message: "เวลาชงรวมไม่ถูกต้อง" });
  }

  const bloomCount = steps.filter((s) => s.kind === "bloom").length;
  if (profile === "percolation" && bloomCount === 0) {
    pushReason(reasons, { code: "NO_BLOOM", level: "REVIEW", message: "สูตร percolation ไม่มีขั้น bloom (ตรวจสอบว่าเจตนาแบบนี้)" });
  }
  if (bloomCount > 1) {
    pushReason(reasons, { code: "MULTI_BLOOM", level: "REVIEW", message: "มี bloom มากกว่า 1 ครั้ง (ตรวจสอบความตั้งใจ)" });
  }

  return {
    status: mergeStatus(reasons),
    reasons,
    steps,
    totalWaterG,
    targetWaterG: target,
    totalDurationSec,
    profile,
    config,
  };
}

export function validatePercolationRecipe(
  recipe: Recipe,
  method: BrewMethod | null | undefined,
  config?: Partial<BrewValidationConfig>
): BrewValidationResult {
  const cfg = { ...DEFAULT_BREW_VALIDATION_CONFIG, ...(config ?? {}) };
  const steps = normalizePercolationRecipe(recipe, cfg);
  return validateBrewPlan({ steps, targetWaterG: recipe.waterG, method, config: cfg });
}

export function validatePlanSteps(
  planSteps: PlanStepLike[],
  targetWaterG: number,
  method: BrewMethod | null | undefined,
  config?: Partial<BrewValidationConfig>
): BrewValidationResult {
  const cfg = { ...DEFAULT_BREW_VALIDATION_CONFIG, ...(config ?? {}) };
  const steps = normalizePlanSteps(planSteps, targetWaterG, cfg);
  return validateBrewPlan({ steps, targetWaterG, method, config: cfg });
}

// --- pace map (Parkee, 2026-12-16) -----------------------------------------
// คำบอกวิธีเท อ่านก่อนตัวเลข — บอกครบทุกครั้ง:
//   [ความสูงหัวกา] [แรงวน] [CENTER] [เร็ววน] POUR
//   เช่น  LOW HARD FAST POUR (สูตรปกติ) · PAR EASY CENTER SLOW POUR (สูตรจงใจลด turbulence)
// ที่มาของแต่ละช่อง (กฎของพี่):
//   ความสูงหัวกา + เร็ววน = อัตราเทของขั้นนั้นในสูตร (น้ำ ÷ เวลาเท) — เทเร็ว = LOW/FAST, เทช้า = HIGH/SLOW
//   แรงวน = MEDIUM ปกติ · HARD เมื่อขั้นนั้นเทเร็ว · EASY + SLOW เมื่อ sensory สั่งลดการวน
//   CENTER = ใส่เฉพาะเมื่อสูตรจงใจลด turbulence (เทกลาง = turbulence น้อย) · อุปกรณ์ที่เทไม่ใช่กลาง (Hoop) ไม่ใส่เลย

// คำ pace อ่านจาก lib/brew-rules.json (pace.*Words) — เป็น string เพื่อให้แก้คำได้ในไฟล์กฎ
export type SwirlSpeed = string; // เร็ววน
export type SwirlForce = string; // แรงวน
export type KettleHeight = string; // ความสูงหัวกา
export type PourPosition = string; // จุดเท

export type PourTechnique = {
  height: KettleHeight;
  swirlForce: SwirlForce;
  swirlSpeed: SwirlSpeed;
  position?: PourPosition;
};

export type PaceNote = PourTechnique & { text: string };

// คำ pace + รสที่ลด turbulence อ่านจาก lib/brew-rules.json
const PACE_HEIGHT = rules.pace.heightWords; // [ช้า, กลาง, เร็ว]
const PACE_SPEED = rules.pace.swirlSpeedWords; // [ช้า, กลาง, เร็ว]
const PACE_FORCE = rules.pace.swirlForceWords; // [เบา, กลาง, แรง]
const PACE_CENTER = rules.pace.centerWord;

/** รสที่ถือว่าจงใจลด turbulence — อ่านจาก lib/brew-rules.json (pace.reduceSwirlTastes) */
export const REDUCE_SWIRL_TASTES: readonly BadTasteId[] = rules.pace.reduceSwirlTastes as BadTasteId[];

export function shouldReduceSwirl(badTasteIds: readonly string[]): boolean {
  return badTasteIds.some((id) => REDUCE_SWIRL_TASTES.includes(id as BadTasteId));
}

/** ระดับอัตราเทของขั้น: 0 = ช้า · 1 = กลาง · 2 = เร็ว (ไม่รู้ค่า = กลาง) */
function pourVigorOf(flowGps: number | null | undefined, config: BrewValidationConfig): 0 | 1 | 2 {
  if (typeof flowGps !== "number" || !Number.isFinite(flowGps) || flowGps <= 0) return 1;
  return flowGps < config.heightSlowBelowGps ? 0 : flowGps > config.heightFastAboveGps ? 2 : 1;
}

/**
 * วิธีเทของขั้นหนึ่ง — ครบทุกช่องเสมอ:
 *  - ความสูงหัวกา + เร็ววน ตามอัตราเทของขั้นนั้นในสูตร (น้ำ ÷ เวลาเท)
 *  - แรงวน MEDIUM ปกติ · HARD เมื่อขั้นนั้นเทเร็ว
 *  - สูตรจงใจลด turbulence (sensory: ฝืด/โคลน, ฝาด) → แรงวน EASY + เร็ววน SLOW + ใส่ CENTER (เทกลาง = turbulence น้อย)
 *  - สูตรปกติไม่ใส่ CENTER · อุปกรณ์ที่ lever ระบุว่าเทไม่ใช่กลาง (noCenter) ไม่ใส่ CENTER ทุกกรณี
 */
export function pourTechniqueOf(
  step: { flowRateGps?: number | null },
  opts: { reduceSwirl: boolean; noCenter?: boolean },
  config: BrewValidationConfig = DEFAULT_BREW_VALIDATION_CONFIG
): PourTechnique {
  const vigor = pourVigorOf(step.flowRateGps, config);
  const technique: PourTechnique = {
    height: PACE_HEIGHT[vigor],
    swirlForce: opts.reduceSwirl ? PACE_FORCE[0] : vigor === 2 ? PACE_FORCE[2] : PACE_FORCE[1],
    swirlSpeed: opts.reduceSwirl || vigor === 0 ? PACE_SPEED[0] : vigor === 2 ? PACE_SPEED[2] : PACE_SPEED[1],
  };
  if (opts.reduceSwirl && !opts.noCenter) technique.position = PACE_CENTER;
  return technique;
}

/** rally-style pace note — ประกอบคำจาก technique; CENTER มีเฉพาะเมื่อสูตรจงใจลด turbulence */
export function paceNoteOf(technique: PourTechnique | null | undefined): PaceNote | null {
  if (!technique) return null;
  const tokens = [technique.height, technique.swirlForce, technique.position, technique.swirlSpeed].filter(
    (t): t is NonNullable<typeof t> => Boolean(t)
  );
  return { ...technique, text: `${tokens.join(" ")} POUR` };
}

export function formatFlowRate(gps: number | null | undefined): string {
  if (gps == null || !Number.isFinite(gps)) return "—";
  return `${gps.toFixed(2)} g/s`;
}
