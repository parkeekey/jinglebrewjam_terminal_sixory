// Equipment data + "3 candidates" suggester.
// Stats are a TEAM RUBRIC built from design facts, NOT a manufacturer spec.
// Source of truth for the numbers: AI brain / knowledge/brewers-database.md (§14, §15.5)

import type { Pour, Recipe } from "./foundation";

export type BrewerClass = "CONICAL" | "FLAT" | "WEDGE" | "TUBE" | "RADIAL";
export type BrewMethod =
  | "percolation"
  | "hybrid"
  | "pressure"
  | "vacuum-siphon"
  | "radial";

export type Brewer = {
  id: string;
  name: string;
  short: string;
  cls: BrewerClass;
  method: BrewMethod;
  cups: string;
  maxWater: number; // ml the brewer is comfortable with
  maxDose: number; // g of grounds
  gooseneck: boolean;
  paper: string;
  stats: { handling: number; flow: number; technique: number; forgiveness: number };
  requires: string[];
  watchOut: string;
  ascii: string;
};

export const BREWERS: Brewer[] = [
  {
    id: "v60-02",
    name: "Hario V60 02",
    short: "V60 02",
    cls: "CONICAL",
    method: "percolation",
    cups: "1–2",
    maxWater: 500,
    maxDose: 22,
    gooseneck: true,
    paper: "V60 02",
    stats: { handling: 10, flow: 9, technique: 9, forgiveness: 4 },
    requires: ["gooseneck", "scale 0.1g", "timer", "filter 02"],
    watchOut: "เซรามิกไม่ preheat = น้ำร้อนตกหลายองศาในเทแรก",
    ascii: "    __________\n    \\  |  |  /\n     \\ |  | /\n      \\|  |/\n       \\  /\n        \\/\n        ||",
  },
  {
    id: "mugen-02",
    name: "Hario V60 Mugen 02",
    short: "MUGEN 02",
    cls: "CONICAL",
    method: "percolation",
    cups: "1–2",
    maxWater: 480,
    maxDose: 24,
    gooseneck: false,
    paper: "V60 02",
    // TEAM RUBRIC (provisional 2026-12-09) — Parkee will test.
    stats: { handling: 5, flow: 5, technique: 3, forgiveness: 8 },
    requires: ["scale 0.1g", "timer", "filter 02"],
    watchOut: "02 จุราว 1–2 ถ้วย (บางแหล่งบอก 4) — รอพี่เทส · กระดาษแนบผนัง ไหลช้า บดละเอียดเกินจะอุด",
    ascii: "    __________\n    \\  * * *  /\n     \\ * * * /\n      \\ * * /\n       \\ * /\n        \\ /\n         ||",
  },
  {
    id: "mugen-switch-02",
    name: "Hario Mugen x Switch 02",
    short: "MUGEN SW",
    cls: "CONICAL",
    method: "hybrid",
    cups: "1",
    maxWater: 220,
    maxDose: 15,
    gooseneck: false,
    paper: "V60 02",
    // TEAM RUBRIC (provisional 2026-12-09) — Parkee will test.
    stats: { handling: 4, flow: 4, technique: 3, forgiveness: 9 },
    requires: ["scale 0.1g", "timer", "filter 02"],
    watchOut: "จบที่ ~200 ml · สูตร 320 g ล้น · ต้องเปิดวาล์วเองหลังแช่",
    ascii: "    __________\n    \\  * * *  /\n     \\ * * * /\n      \\ * * /\n       \\ * /\n        \\ /\n      ( o )\n     [====]",
  },
  {
    id: "v60-switch-02",
    name: "Hario V60 Switch 02",
    short: "SWITCH 02",
    cls: "CONICAL",
    method: "hybrid",
    cups: "1",
    maxWater: 220,
    maxDose: 15,
    gooseneck: false,
    paper: "V60 02",
    stats: { handling: 6, flow: 6, technique: 5, forgiveness: 8 },
    requires: ["scale 0.1g", "timer", "filter 02"],
    watchOut: "จุจริง ~200 ml — สูตร 320 g ล้น",
    ascii: "    __________\n    \\        /\n     \\      /\n      \\    /\n       \\  /\n        \\/\n      ( o )\n     [====]",
  },
  {
    id: "v60-neo-02",
    name: "Hario V60 Neo 02",
    short: "NEO 02",
    cls: "CONICAL",
    method: "percolation",
    cups: "1–2",
    maxWater: 500,
    maxDose: 22,
    gooseneck: true,
    paper: "V60 02",
    stats: { handling: 8, flow: 10, technique: 7, forgiveness: 6 },
    requires: ["gooseneck", "scale 0.1g", "timer", "filter 02"],
    watchOut: "ไหลเร็วกว่า 02 ปกติ — บดละเอียดขึ้นหรือเทช้าลง",
    ascii: "   ___________\n  / ||||||||| \\\n |  |||||||||  |\n  \\___________/\n   |.|.|.|.|.|",
  },
  {
    id: "origami-m",
    name: "Origami M",
    short: "ORIGAMI M",
    cls: "CONICAL",
    method: "percolation",
    cups: "2–4",
    maxWater: 520,
    maxDose: 24,
    gooseneck: true,
    paper: "V60 02 / Kalita 185",
    stats: { handling: 8, flow: 9, technique: 8, forgiveness: 5 },
    requires: ["gooseneck", "scale 0.1g", "timer", "filter 02 หรือ wave 185"],
    watchOut: "เปลี่ยนกระดาษ = เปลี่ยนถ้วย; รุ่นเซรามิกต้อง preheat",
    ascii: "     __________\n     \\ /\\/\\/\\ /\n      \\/\\/\\/\\/\n       \\    /\n        \\  /\n         \\/",
  },
  {
    id: "kalita-185",
    name: "Kalita Wave 185",
    short: "KALITA 185",
    cls: "FLAT",
    method: "percolation",
    cups: "2–4",
    maxWater: 700,
    maxDose: 30,
    gooseneck: true,
    paper: "wave 185",
    stats: { handling: 4, flow: 4, technique: 4, forgiveness: 9 },
    requires: ["gooseneck", "scale 0.1g", "timer", "filter wave 185"],
    watchOut: "รุ่นสแตนเลส: กระดาษเปียกอาจติดก้นบังรู — เช็กหลังเท",
    ascii: "  \\            /\n   \\          /\n    \\_______/\n    | o o o |\n     \\_____/",
  },
  {
    id: "orea-v4",
    name: "Orea V4 Wide",
    short: "OREA V4",
    cls: "FLAT",
    method: "percolation",
    cups: "2–4",
    maxWater: 600,
    maxDose: 36,
    gooseneck: true,
    paper: "wave 185 / flat + Negotiator",
    stats: { handling: 7, flow: 7, technique: 7, forgiveness: 6 },
    requires: ["gooseneck", "scale 0.1g", "timer", "filter 185 + Negotiator"],
    watchOut: "ไม่ใช้ Negotiator แล้วยังเรียก low-bypass = พูดเกินจริง",
    ascii: "   __________\n  /          \\\n |            |\n  \\__________/\n  [_][_][_][_]",
  },
  {
    id: "orea-z1",
    name: "Orea Z1",
    short: "OREA Z1",
    cls: "FLAT",
    method: "percolation",
    cups: "1",
    maxWater: 320,
    maxDose: 18,
    gooseneck: true,
    paper: "SIBARIST Z1",
    stats: { handling: 4, flow: 5, technique: 5, forgiveness: 8 },
    requires: ["gooseneck", "scale 0.1g", "timer", "SIBARIST Z1"],
    watchOut: "เทแรง = fines อุด; ต้อง Rao spin หลังเทแต่ละครั้ง",
    ascii: "   __________\n  /  .......  \\\n |             |\n  \\__________/\n    |__Z1___|",
  },
  {
    id: "clever-l",
    name: "Clever Dripper L",
    short: "CLEVER L",
    cls: "WEDGE",
    method: "hybrid",
    cups: "2",
    maxWater: 540,
    maxDose: 25,
    gooseneck: false,
    paper: "cone #4",
    stats: { handling: 3, flow: 3, technique: 2, forgiveness: 10 },
    requires: ["scale 0.1g", "timer", "filter #4"],
    watchOut: "วางบนแก้วก่อนชง = หยดเลอะ; ล้างวาล์วกันผงติด",
    ascii: "    \\          /\n     \\        /\n      \\______/\n       ( o )\n        | | |",
  },
  {
    id: "gx2-v2",
    name: "GX2 V2",
    short: "GX2 V2",
    cls: "CONICAL",
    method: "vacuum-siphon",
    cups: "2–4",
    maxWater: 600,
    maxDose: 30,
    gooseneck: true,
    paper: "V60 02 / disc 155–185",
    stats: { handling: 6, flow: 9, technique: 6, forgiveness: 7 },
    requires: ["gooseneck", "scale 0.1g", "timer", "filter 02"],
    watchOut: "ไม่ปรับความยาวท่อ 3 ท่อน = flow ไม่คงที่",
    ascii: "   ___________\n  /     /\\    \\\n |     /  \\    |\n  \\___________/\n      |  |\n      :  :\n      |  |",
  },
  {
    id: "aeropress",
    name: "AeroPress",
    short: "AEROPRESS",
    cls: "TUBE",
    method: "pressure",
    cups: "1",
    maxWater: 250,
    maxDose: 20,
    gooseneck: false,
    paper: "disc ~63 mm",
    stats: { handling: 7, flow: 6, technique: 6, forgiveness: 8 },
    requires: ["scale 0.1g", "timer", "filter 63 mm"],
    watchOut: "อย่าใช้สูตรดริปตรง ๆ — ไม่มี pours/bloom",
    ascii: "     _____\n    |     |\n    |=====|\n    |     |\n    |~~~~~|\n    |_____|\n     ( o )",
  },
  {
    id: "hoop",
    name: "Ceado Hoop",
    short: "HOOP",
    cls: "RADIAL",
    method: "radial",
    cups: "1–2",
    maxWater: 320,
    maxDose: 20,
    gooseneck: false,
    paper: "disc 62 mm",
    stats: { handling: 2, flow: 3, technique: 1, forgiveness: 10 },
    requires: ["scale 0.1g", "timer", "disc 62 mm", "แก้วปากกว้าง"],
    watchOut: "โดสสูงสุด 20 g · ต้องใช้แก้วปากกว้างหูจับต่ำ",
    ascii: "   ___________\n  / ~~~   ~~~ \\\n |    ___      |\n  \\__________/\n    o o o o",
  },
];

// One paragraph per device — plain language, friendly, no invented numbers.
export const BREWER_BIO: Record<string, string> = {
  "v60-02":
    "V60 คือกรวย 60 องศาที่มีรูใหญ่รูเดียว ไม่มีอะไรกั้นน้ำไว้เลย น้ำจะไหลเร็วหรือช้าเลยขึ้นอยู่กับมือของคุณคนเดียว — ถ้าคุณชอบความรู้สึกว่าทุกอย่างอยู่ในกำมือ ตัวนี้ให้ได้เต็มที่ แต่ก็ไม่ค่อยให้อภัยถ้าเทพลาด ถ้าเลือก ceramic อย่าลืมล้างด้วยน้ำร้อนก่อนชงทุกครั้งนะ ไม่งั้นน้ำจะเย็นลงทันทีในเทแรก และกระดาษต้องเป็นเบอร์ 02 เท่านั้น",
  "mugen-02":
    "Mugen คือ V60 ที่ถูกทำให้ 'เทง่าย' ที่สุดในบ้านเดียวกัน — ไม่มีซี่ในกรวย เปลี่ยนเป็นร่องดาวเล็ก ๆ กระดาษจะแนบผนังและน้ำไหลช้าลงเอง คุณจึงเทน้ำทั้งหมดรวดเดียวได้โดยไม่ต้องคุมจังหวะให้เป๊ะ แลกมากับ drawdown ที่ช้ากว่าและความจุ 02 ที่ราว 1–2 ถ้วย (บางแหล่งบอกถึง 4 — รอพี่เทส)",
  "mugen-switch-02":
    "Mugen x Switch คือ Mugen ที่ยกฐานวาล์วของ Switch มาใส่ — จะเทครั้งเดียวแบบ Mugen ก็ได้ หรือปิดวาล์วแช่แล้วค่อยปล่อยแบบ immersion ก็ได้ จบที่ประมาณ 200 ml จึงเป็นตัว 1 ถ้วยจริง ๆ ต้องใช้กระดาษ V60 02",
  "v60-switch-02":
    "ถ้าคุณรู้สึกว่า V60 ใจแข็งเกินไป ลอง Switch ดูได้ — ตัวกรวยเหมือนกันเป๊ะ แต่มีลูกบอลวาล์วกับคันโยกอยู่ที่ฐาน คุณปิดวาล์วไว้ แช่กาแฟให้เต็มที่แล้วค่อยเปิดให้ไหลลง เราจะคุมเวลาแช่กับเวลาไหลแยกกันได้ ซึ่งทำให้ชงซ้ำได้ง่ายขึ้นมาก แลกมากับความจุที่จุจริงแค่ประมาณ 200 ml เท่านั้น",
  "v60-neo-02":
    "Neo คือ V60 ที่ถูกออกแบบใหม่ให้ไหลคล่องขึ้น จากซี่หยาบ ๆ กลายเป็น 72 ซี่ละเอียดที่รวมกันเป็น 9 ทางตรงฐาน ตัวถังเป็น Tritan ที่ทำบางเป็นพิเศษและไม่มีหูจับ ปากกรวยก็กว้างกว่าเดิม — ผลคือตัวอุปกรณ์ช่วยคุณมากขึ้น แต่ถ้าใช้สูตรเดิมจะไหลเร็วเกินไปนิด ต้องบดละเอียดขึ้นหรือเทช้าลงหน่อย",
  "origami-m":
    "Origami เป็นกรวย 20 ซี่ที่ลูกเล่นอยู่ตรงกระดาษ — ใส่กระดาษทรงกรวยก็ได้ ทรง wave ก็ได้ สลับกันแล้วได้ถ้วยคนละอารมณ์โดยไม่ต้องซื้อกรวยใหม่ ตัว M ชงได้ถึงประมาณ 4 ถ้วย มีทั้งพอร์ซเลน Mino-yaki ที่สวยและเก็บความร้อนดี กับรุ่น Air ที่ทำจากเรซิน เบากว่าครึ่ง เหมาะถ้าต้องพกไปไหนหรือชงหลายรอบติดกัน",
  "kalita-185":
    "Kalita คือรุ่นที่ใจดีกับคนเพิ่งเริ่มที่สุดในกลุ่มกรวย ก้นแบนมีรูเล็ก 3 รู ใช้กระดาษ wave ที่จีบเป็นถ้วย รูเล็กพวกนี้ช่วยชะลอน้ำให้เอง เบดแบนก็สกัดได้สม่ำเสมอ — เทไม่ค่อยเก่งก็ยังได้ถ้วยที่ดื่มได้ แลกกับความคล่องตัวที่น้อยกว่า V60 และกระดาษที่แพงและหายากกว่าหน่อย",
  "orea-v4":
    "Orea V4 เป็นถังก้นแบนที่เปลี่ยนก้นได้ 4 แบบ (Fast / Classic / Open / Apex) และมีสองทรงคือ Narrow กับ Wide — คุณปรับพฤติกรรมการไหลได้ด้วยการเปลี่ยนชิ้นส่วน ไม่ต้องไปฝืนเปลี่ยนเทคนิคตัวเอง ข้อหนึ่งที่ต้องรู้คือ ถ้าไม่ใช้ Negotiator ดัดกระดาษให้ชิดผนัง ก็ยังไม่ควรเรียกมันว่า low-bypass เต็มปากเสียง",
  "orea-z1":
    "Z1 เป็นถังที่น้ำทุกหยดต้องผ่านผงกาแฟ ไม่มีทางลัดเลย เพราะพื้นที่กระดาษเล็กมาก มันจึงมีตัวกระจายน้ำในตัวช่วยก่อนน้ำจะกระทบผง — ได้ถ้วยที่สะอาดและสม่ำเสมอมาก แต่ต้องเทนุ่ม ๆ และใช้กระดาษ SIBARIST เฉพาะรุ่นนี้เท่านั้น",
  "clever-l":
    "Clever เป็นตัวที่ง่ายที่สุดในกลุ่มนี้ วางบนแก้วแล้ววาล์วจะเปิดเอง คุณแค่ใส่ผง ใส่น้ำทั้งหมด คนเบา ๆ รอ 2–4 นาที แล้วยกไปวางบนแก้วให้ไหลลง — ไม่ต้องมีกาต้มน้ำคอหงส์ ไม่ต้องเทเก่ง ได้บอดี้เต็ม ๆ แต่สะอาดกว่า French press",
  "gx2-v2":
    "GX2 เป็นกรวยไร้ซี่ที่มี cone อยู่กลางและมีท่อระบายแคบ ๆ พอน้ำถึงระดับหนึ่ง มันจะดูดน้ำออกด้วยแรงดันลบ เร็วกว่าการไหลตาม gravity ประมาณสองเท่า V2 ทำท่อเป็น 3 ท่อนต่อได้ สั้นคือช้า ยาวคือเร็ว และถ้าถอด cone ออกใส่แผ่น GX2 Flat ก็กลายเป็น flat bed ได้เลย",
  aeropress:
    "AeroPress ไม่ใช่ดริปนะ แต่มันพกง่ายและให้อภัยมาก คุณใช้มือดันลูกสูบอัดน้ำผ่านผงกับกระดาษแผ่นกลม — เป็นแรงดันจากมือ ไม่ใช่สูญญากาศ จึงไม่มี pours หรือ bloom ให้ต้องคิด เลือกได้ทั้งแบบตั้ง (classic) แบบคว่ำ (inverted) หรือใช้ flow control cap ที่กั้นน้ำไว้จนคุณพร้อมกด",
  hoop:
    "Hoop คือคำตอบของคนที่ไม่อยากยืนเทนาน ๆ น้ำจะถูกกักไว้ในรางรอบนอก แล้วซึมเข้าหาผงจาก 12 รูด้านข้างก่อนผ่านกระดาษแผ่นกลม — เทครั้งเดียวแล้วเดินจากไปได้เลย ไม่ต้องใช้เทคนิคอะไร แต่โดสจำกัดที่ 20 g และต้องใช้แก้วปากกว้างหูจับต่ำด้วย",
};

export function bioOf(id: string): string {
  return BREWER_BIO[id] ?? "";
}

export type MaterialId = "PLASTIC" | "CERAMIC" | "GLASS" | "METAL";

export type MaterialAdvice = {
  suggested: string;
  /** which of the four materials we actually recommend (chips) */
  rec: MaterialId;
  /** materials this device is actually sold in */
  has: MaterialId[];
  why: string;
  others: string;
};

// Material = mainly a heat question, not a taste question (see brewers-database.md §1).
// One shared sentence per material so every device explains heat the same way.
export const MATERIAL_NOTE: Record<MaterialId, string> = {
  PLASTIC:
    "เบาและแทบไม่ดูดความร้อนจากน้ำ — น้ำร้อนไปถึงผงเต็มที่ ไม่ต้อง preheat · แลกกับความสึกหรอเมื่อใช้ไปนาน",
  CERAMIC:
    "อุ่นแล้วเก็บความร้อนได้นานที่สุด · ถ้าไม่ preheat น้ำเทแรกจะตกหลายองศา ต้องล้างน้ำร้อนก่อนชงทุกครั้ง",
  GLASS:
    "เห็น drawdown ชัดที่สุด เก็บความร้อนกลาง ๆ · ต้อง preheat และแตกง่ายกว่าวัสดุอื่น",
  METAL:
    "คายความร้อนเร็วที่สุด (copper แย่สุด) · ต้อง preheat หนักและรีบชง ไม่เหมาะกับคนที่เทช้า",
};

export const MATERIAL_ORDER: MaterialId[] = ["PLASTIC", "CERAMIC", "GLASS", "METAL"];

export const MATERIAL_ADVICE: Record<string, MaterialAdvice> = {
  "mugen-02": {
    suggested: "PLASTIC (AS resin)",
    rec: "PLASTIC",
    has: ["PLASTIC", "CERAMIC"],
    why: "รุ่น plastic เบาและแทบไม่ดูดความร้อนจากน้ำ เหมาะกับการเทครั้งเดียวที่ไม่อยากเสียเวลา preheat",
    others: "ceramic = อุ่นแล้วเก็บความร้อนได้นานกว่า แต่ต้อง preheat ทุกครั้ง",
  },
  "mugen-switch-02": {
    suggested: "AS resin + SILICONE BASE",
    rec: "PLASTIC",
    has: ["PLASTIC", "CERAMIC"],
    why: "ตัวกรวย plastic เบาและเก็บความร้อนได้ดี ส่วนฐานซิลิโคนพร้อมวาล์วเป็นชิ้นส่วนที่ให้มาในรุ่นนี้",
    others: "ceramic version มีเหมือนกัน หนักกว่าและเก็บความร้อนนานกว่าถ้าอุ่นก่อน",
  },
  "v60-02": {
    suggested: "PLASTIC (AS resin)",
    rec: "PLASTIC",
    has: ["PLASTIC", "CERAMIC", "GLASS", "METAL"],
    why: "ถ้าให้แนะนำจริง ๆ หนูเลือก plastic ค่ะ เพราะมันแทบไม่ดูดความร้อนจากน้ำเลย น้ำร้อนของคุณจะไปถึงกาแฟเต็ม ๆ ใจ และไม่ต้องมานั่ง preheat ให้ยุ่งยาก แถมทนตกและราคายังถูกที่สุดในตระกูลด้วย",
    others:
      "ceramic อุ่นแล้วเก็บความร้อนได้นาน แต่ล้างน้ำร้อนก่อนชงทุกครั้ง · glass อยู่กลาง ๆ เห็นการไหลชัด · stainless/copper/titanium สวยและเท่ แต่คายความร้อนเร็วที่สุด ต้องรีบชงหน่อย",
  },
  "v60-switch-02": {
    suggested: "CERAMIC",
    rec: "CERAMIC",
    has: ["CERAMIC", "GLASS"],
    why: "Switch ต้องแช่หลายนาที เลยอยากได้ตัวที่เก็บความร้อนได้นาน ceramic ทำได้ดีกว่า และให้ความรู้สึกอุ่นมือตอนยกด้วย",
    others: "glass เห็นการไหลชัดกว่า แต่ความร้อนลดเร็วกว่า ceramic นิดหนึ่ง",
  },
  "v60-neo-02": {
    suggested: "TRITAN",
    rec: "PLASTIC",
    has: ["PLASTIC"],
    why: "Neo มีวัสดุเดียวเป็น Tritan ที่ทำบางเป็นพิเศษเพื่อลดการสูญเสียความร้อน เลยไม่ต้องเลือกให้ปวดหัวเลยค่ะ",
    others: "ไม่มีตัวเลือกวัสดุอื่นในรุ่นนี้",
  },
  "origami-m": {
    suggested: "PORCELAIN (Mino-yaki)",
    rec: "CERAMIC",
    has: ["CERAMIC", "PLASTIC"],
    why: "พอร์ซเลนญี่ปุ่นเก็บความร้อนได้ดี สีก็มีให้เลือกเยอะ เหมาะถ้าคุณชอบชงเป็นงานอดิเรกและอยากได้ของที่วางบนโต๊ะแล้วสวย",
    others: "รุ่น Air (AS resin) เบากว่าครึ่ง ใส่ dishwasher ได้ เหมาะถ้าต้องพกไปข้างนอกหรือชงหลายรอบติดกัน",
  },
  "kalita-185": {
    suggested: "CERAMIC หรือ GLASS",
    rec: "CERAMIC",
    has: ["CERAMIC", "GLASS", "METAL"],
    why: "ceramic เก็บความร้อนได้นานและเห็นการไหลสม่ำเสมอ และไม่มีปัญหาเรื่องกระดาษไปติดก้นบังรู",
    others: "stainless ทนที่สุด แต่บางรุ่นกระดาษเปียกอาจไปปิดรู 3 รูตอนเทจบ ต้องเช็กให้ดี · glass ระวังแตก",
  },
  "clever-l": {
    suggested: "PLASTIC (BPA-free / Tritan)",
    rec: "PLASTIC",
    has: ["PLASTIC"],
    why: "รุ่นที่ขายอยู่ทำจากพลาสติก BPA-free / Tritan ทั้งตัว จึงเบาและไม่ดูดความร้อน แลกกับพลาสติกที่สึกได้ตามเวลาและวาล์วที่อาจซึมเมื่อใช้ไปนาน",
    others: "ไม่มีรุ่น ceramic / glass / metal",
  },
  "gx2-v2": {
    suggested: "TRITAN",
    rec: "PLASTIC",
    has: ["PLASTIC"],
    why: "ตัวกรวยเป็น Tritan ที่ทนความร้อนได้ช่วง 85–99 °C — เป็นวัสดุเดียวของรุ่นนี้ เลยต้องคุมอุณหภูมิน้ำให้อยู่ในช่วงนี้",
    others: "ไม่มีตัวเลือกวัสดุอื่น",
  },
  aeropress: {
    suggested: "PLASTIC (Original / Clear)",
    rec: "PLASTIC",
    has: ["PLASTIC", "METAL"],
    why: "ตัวหลักเป็นพลาสติก เบาและพกง่าย ไม่ดูดความร้อนจากน้ำมาก — เหมาะกับการกดที่ใช้เวลาสั้น ๆ อยู่แล้ว",
    others: "รุ่น Premium / Steel เป็นโลหะ หนักกว่าและคายความร้อนเร็วกว่า",
  },
};

export function materialOf(id: string): MaterialAdvice | null {
  return MATERIAL_ADVICE[id] ?? null;
}

export type TasteKey = "sweet" | "sour" | "balanced";

export type Answers = {
  control: 1 | 2 | 3 | 4 | 5;
  gooseneck: boolean;
  cups: 1 | 2 | 4 | 6;
  /** what you just tasted — used to bias the METHOD, not to promise a result */
  taste?: TasteKey;
};

export type Slot =
  | "MAX_CONTROL"
  | "BALANCED"
  | "MOST_FORGIVING"
  | "ALTERNATE_METHOD";

export type CapacityFit = "full" | "scaled";

export type Suggestion = {
  slot: Slot;
  brewer: Brewer;
  why: string;
  tasteWhy: string;
  cap: CapacityFit;
  capNote: string | null;
};

// 1 cup read as ~200–220 ml of water (a ~15 g / 1:15 brew), so 200 ml brewers can answer "1 cup".
const CUPS_ML: Record<number, number> = { 1: 220, 2: 350, 3: 450, 4: 600, 6: 800 };

/** water volume (ml / g) the app plans for a cup count — one source for every caller */
export function cupsToMl(cups: number): number {
  return CUPS_ML[cups] ?? 350;
}

const SLOT_LABEL: Record<Slot, string> = {
  MAX_CONTROL: "MAX CONTROL",
  BALANCED: "ตรงกับมือคุณ",
  MOST_FORGIVING: "MOST FORGIVING",
  ALTERNATE_METHOD: "อีกวิธีที่ตรงรส",
};

// ---------------------------------------------------------------------------
// Taste → method bias. TEAM DEFAULT (2026-12-09) — a heuristic from how each
// method extracts, NOT a measured tasting result. 2 = usually the better match.
// ---------------------------------------------------------------------------
const TASTE_FIT: Record<BrewMethod, Record<TasteKey, number>> = {
  percolation: { sweet: 1, sour: 2, balanced: 1 },
  hybrid: { sweet: 2, sour: 1, balanced: 2 },
  pressure: { sweet: 2, sour: 1, balanced: 1 },
  radial: { sweet: 1, sour: 2, balanced: 1 },
  "vacuum-siphon": { sweet: 1, sour: 2, balanced: 2 },
};

/** how well a method is claimed to match a taste key — 2 = usually the better match */
export function tasteFitOf(method: BrewMethod, taste: TasteKey): number {
  return TASTE_FIT[method][taste];
}

const TASTE_WHY: Record<BrewMethod, Record<TasteKey, string>> = {
  percolation: {
    sweet: "กรวยไหลผ่าน: ดึงความหวานได้ชัด แต่ body บางกว่า — ต้องคุมการเทให้สม่ำเสมอ",
    sour: "กรวยไหลผ่าน: ดึงกรดและกลิ่นได้ดีที่สุดในบรรดาวิธี — เหมาะกับถ้วยเปรี้ยว/หอม",
    balanced: "กรวยไหลผ่าน: สมดุลและสะอาด เป็นค่ากลางที่คุมได้ง่ายที่สุด",
  },
  hybrid: {
    sweet: "แช่ + ปล่อย: เวลาแช่ช่วยดึงความหวานและ body ขึ้นมา",
    sour: "แช่ + ปล่อย: ดึงกรดได้น้อยกว่ากรวยล้วน — ถ้าอยากเปรี้ยวให้สั้นเวลาแช่ลง",
    balanced: "แช่ + ปล่อย: แยกเวลาแช่กับเวลาไหลได้ จึงกลับมาสมดุลง่าย",
  },
  pressure: {
    sweet: "แรงดัน: สกัดเข้มและหวานชัดในเวลาสั้น",
    sour: "แรงดัน: กรดจะถูกกลบด้วย body — ต้องลดเวลาแช่ถ้าอยากเปรี้ยว",
    balanced: "แรงดัน: คุมเวลาแช่และแรงกดแยกกัน จึงจัดสมดุลได้ตรงมือ",
  },
  radial: {
    sweet: "น้ำซึมจากข้าง: ถ้วยสะอาด body เบา — ความหวานจะบางแต่ชัด",
    sour: "น้ำซึมจากข้าง: เก็บกลิ่นและกรดได้ดีเพราะแทบไม่มีการกวน",
    balanced: "น้ำซึมจากข้าง: นิ่งและสม่ำเสมอ ไม่ต้องใช้มือเลย",
  },
  "vacuum-siphon": {
    sweet: "แรงดูด: ไหลเร็วกว่า gravity — ต้องเทถี่ขึ้นเพื่อไม่ให้สกัดเกิน",
    sour: "แรงดูด: ดึงกรดและกลิ่นได้ชัด แต่หน้าต่างเวลาสั้น",
    balanced: "แรงดูด: คุมด้วยความยาวท่อและจังหวะการเท",
  },
};

// ---------------------------------------------------------------------------
// Agitation / turbulence — the app previously had NO variable for pour height,
// stirring, swirl or flow strength (Parkee, 2026-12-09). We cannot measure these
// yet, so the app recommends exactly ONE lever per device and asks the user to
// hold that one. Numbers stay pending; the sentence is what we can stand behind.
// ---------------------------------------------------------------------------
export type AgitationPick = {
  lever: string;
  how: string;
  why: string;
  ifChanged: string;
  /** ค่าสำหรับ pace map — noCenter: อุปกรณ์นี้เทไม่ใช่กลาง (pace map จะไม่ใส่ CENTER) */
  pace?: { noCenter?: true };
};

export const AGITATION: Record<string, AgitationPick> = {
  "v60-02": {
    lever: "ความสูงปลายกา",
    how: "เทจากสูง ~10 ซม. ให้น้ำไหลลงกลางเบด · ไม่ต้องคนเลย",
    why: "V60 ไวต่อ turbulence มากที่สุด — สายน้ำที่สูงและเบาจะคนผงให้เองโดยไม่ต้องใช้ช้อน",
    ifChanged: "ถ้าเทต่ำหรือเทแรง ต้องชดเชยด้วยการบดหยาบขึ้น 1 สเต็ป (ยังไม่มีเลขที่วัดได้)",
  },
  "mugen-02": {
    lever: "เทครั้งเดียวช้า ๆ",
    how: "เทรวดเดียวให้ระดับน้ำขึ้นสม่ำเสมอ · ไม่ต้องคน",
    why: "Mugen ถูกออกแบบให้ไม่ต้องใช้เทคนิค — การคนจะทำให้ fines อุดร่องดาวและไหลช้าลง",
    ifChanged: "ถ้าคนหรือเทหลายรอบ ต้องบดหยาบขึ้น เพราะ drawdown จะช้าลงทันที",
  },
  "v60-switch-02": {
    lever: "คน 1 ครั้งตอนปิดวาล์ว",
    how: "ปิดวาล์ว เทน้ำทั้งหมด คนเบา ๆ 1 รอบตอน 1:00 แล้วปล่อย",
    why: "ตอนวาล์วปิดผงจมอยู่ในน้ำ — คน 1 รอบช่วยให้สกัดสม่ำเสมอโดยไม่ต้องพึ่งการเท",
    ifChanged: "ถ้าไม่คน ต้องยืดเวลาแช่ขึ้น · ถ้าคนแรง/หลายรอบ จะฝืดและขม",
  },
  "mugen-switch-02": {
    lever: "ไม่คน — ปล่อยให้น้ำทำงาน",
    how: "ปิดวาล์ว เทครั้งเดียว รอ 2:00 เปิดวาล์ว",
    why: "ฐานวาล์วทำงานแทนมือแล้ว — การคนเพิ่มจะทำให้ fines ผ่านกระดาษมากขึ้น",
    ifChanged: "ถ้าคน ต้องบดหยาบขึ้นและลดเวลาแช่ลง",
  },
  "v60-neo-02": {
    lever: "ความสูงปลายกา",
    how: "เทสูงปานกลาง ~10 ซม. เป็นวงกลาง · ไม่ต้องคน",
    why: "Neo ไหลเร็วกว่า V60 เดิม — ถ้าเทแรงจะยิ่งไหลเร็วและจบก่อนเวลา",
    ifChanged: "ถ้าเทต่ำ/เบาเกิน น้ำจะจมและอุด — บดหยาบขึ้นหรือเทสูงขึ้น",
  },
  "origami-m": {
    lever: "จุดที่เท",
    how: "เทลงกลางกรวย อย่าให้ชนผนังหรือกระดาษ",
    why: "Origami มี 20 ซี่และผนังเอียง — สายน้ำที่ชนผนังจะไหลลัดออกข้างโดยไม่ผ่านผง",
    ifChanged: "ถ้าเทชนผนัง ต้องบดละเอียดขึ้นเพื่อชดเชยการสกัดที่หายไป",
  },
  "kalita-185": {
    lever: "การรักษาระดับน้ำ",
    how: "เทเป็นวงกลางให้ระดับน้ำคงที่เหนือเบด · ไม่ต้องคน",
    why: "Kalita มีรู 3 รูเล็ก — ระดับน้ำที่คงที่ทำให้แรงกดบนเบดสม่ำเสมอ ซึ่งคือหัวใจของรุ่นนี้",
    ifChanged: "ถ้าปล่อยให้น้ำลดจนแห้งแล้วค่อยเท ต้องบดละเอียดขึ้น",
  },
  "orea-v4": {
    lever: "กระดาษแนบผนัง (Negotiator)",
    how: "ดัดกระดาษให้แนบผนังทุกด้าน · ไม่ต้องคน",
    why: "ถ้ากระดาษไม่แนบ น้ำจะลัดข้าง (bypass) — ตัวเลข extraction จะเชื่อถือไม่ได้เลย",
    ifChanged: "ถ้าไม่ใช้ Negotiator ต้องยอมรับว่า bypass สูงขึ้น และบดละเอียดขึ้น",
  },
  "orea-z1": {
    lever: "Rao spin 1 ครั้งหลังเท",
    how: "หลังเทแต่ละครั้ง หมุนเบด 1 รอบเบา ๆ พอเรียบ",
    why: "Z1 กระดาษเล็กมาก — ผงที่เกาะข้างจะไม่ถูกสกัดถ้าไม่หมุนให้กลับเข้ากลาง",
    ifChanged: "ถ้าไม่หมุน ต้องบดละเอียดขึ้นหรือยืดเวลารอบสุดท้าย",
  },
  "clever-l": {
    lever: "คน 1 ครั้งตอน 0:30",
    how: "เทน้ำทั้งหมด คนเบา ๆ 1 รอบตอน 0:30 แล้วปล่อยนิ่ง",
    why: "แช่ทั้งตัวแล้วไม่คน ผงจะเกาะกันเป็นก้อนและสกัดไม่ทั่ว",
    ifChanged: "ถ้าคนหลายรอบ ตะกอนจะผ่านวาล์วและฝืด — ลดเวลาแช่ลง",
  },
  "gx2-v2": {
    lever: "ความยาวท่อ 3 ท่อน",
    how: "ตั้งท่อให้สุดแล้วล็อก · ท่อสั้น = ไหลช้า, ท่อยาว = ไหลเร็ว",
    why: "GX2 ใช้แรงดันลบ — ความยาวท่อคือตัวกำหนด flow หลัก ไม่ใช่การเท",
    ifChanged: "ถ้าเปลี่ยนความยาวท่อ ต้องเปลี่ยนจังหวะเทตาม (ท่อสั้น = เทถี่ขึ้น)",
  },
  aeropress: {
    lever: "แรงกด",
    how: "กดช้าและสม่ำเสมอ ~20–30 วิ จนสุด · อย่ากดกระตุก",
    why: "แรงกดคือตัวแปรที่เปลี่ยนรสมากที่สุดใน AeroPress — เวลาแช่แก้ได้ทีหลัง แต่แรงกดที่กระตุกแก้ไม่ได้",
    ifChanged: "ถ้ากดเร็ว/แรง ต้องบดหยาบขึ้นและลดเวลาแช่ลง",
  },
  hoop: {
    lever: "ไม่มี — เทครั้งเดียวแล้วปล่อย",
    how: "เทน้ำทั้งหมดลงรางรอบนอกครั้งเดียว แล้วรอ",
    why: "Hoop กักน้ำไว้ข้างนอกและซึมเข้าหาผงเอง — การคนหรือเทซ้ำจะทำลายข้อดีข้อนี้",
    ifChanged: "ถ้าเทซ้ำหรือคน ต้องบดหยาบขึ้นเพื่อไม่ให้ fines อุดรูข้าง",
    pace: { noCenter: true }, // "เทลงรางรอบนอก" — ไม่ใช่การเทกลาง
  },
};

export function agitationOf(id: string): AgitationPick | null {
  return AGITATION[id] ?? null;
}

// ---------------------------------------------------------------------------
// Capacity fit — the app must stay flexible: a 200 ml brewer can still be
// recommended for a 2-cup request, by scaling the dose down instead of hiding
// the device (the old hard filter is what kept every Switch off the list).
// ---------------------------------------------------------------------------
export function capacityOf(b: Brewer, needMl: number): CapacityFit {
  return b.maxWater >= needMl ? "full" : "scaled";
}

export function fitToBrewer(
  r: Recipe,
  b: Brewer | null
): { recipe: Recipe; scaled: boolean; note: string | null } {
  if (!b || r.waterG <= b.maxWater) return { recipe: r, scaled: false, note: null };
  const ratio = r.ratio;
  const doseG = Math.max(10, Math.floor(b.maxWater / ratio));
  const waterG = Math.round(doseG * ratio);
  const bloomG = Math.round(doseG * 2.5);
  const pours: Pour[] = r.pours.map((p, i) => {
    const frac = (parseFloat(p.toG) || 0) / r.waterG;
    const g = i === r.pours.length - 1 ? waterG : Math.round(waterG * frac);
    return { at: p.at, toG: `${g} g` };
  });
  const secs = r.bloom.split("/")[1]?.trim() ?? "40 s";
  return {
    recipe: { ...r, doseG, waterG, pours, bloom: `${bloomG} g / ${secs}` },
    scaled: true,
    note: `อุปกรณ์นี้จุ ~${b.maxWater} ml → ลดโดสเป็น ${doseG} g / น้ำ ${waterG} g ให้พอดี (TEAM DEFAULT — ยังไม่ได้ชงทดสอบ)`,
  };
}

export function slotLabel(s: Slot): string {
  return SLOT_LABEL[s];
}

function whyFor(b: Brewer, a: Answers, cap: CapacityFit): string {
  const bits = [`คุมมือ ${b.stats.handling}/10`, `ให้อภัย ${b.stats.forgiveness}/10`];
  bits.push(`กระดาษ ${b.paper}`);
  if (!b.gooseneck) bits.push("ไม่ต้องคอหงส์");
  if (b.maxDose < 20) bits.push(`โดสสูงสุด ${b.maxDose} g`);
  if (a.gooseneck && b.gooseneck) bits.push("ใช้คอหงส์ที่คุณมี");
  if (cap === "scaled") bits.push(`จุ ${b.maxWater} ml — ต้องลดโดส`);
  return bits.join(" · ");
}

function maxBy<T>(items: T[], score: (t: T) => number[]): T | undefined {
  let best: T | undefined;
  let bestScore: number[] | undefined;
  for (const it of items) {
    const s = score(it);
    if (!bestScore) {
      best = it;
      bestScore = s;
      continue;
    }
    for (let i = 0; i < s.length; i++) {
      if (s[i] === bestScore[i]) continue;
      if (s[i] > bestScore[i]) {
        best = it;
        bestScore = s;
      }
      break;
    }
  }
  return best;
}

type Row = {
  b: Brewer;
  cap: CapacityFit;
  tasteFit: number;
  hGap: number;
  fGap: number;
};

export function suggestBrewers(a: Answers): {
  picks: Suggestion[];
  relaxed?: "capacity" | "taste";
} {
  const need = CUPS_ML[a.cups] ?? 350;
  const taste: TasteKey = a.taste ?? "balanced";
  const targetH = a.control * 2;
  const targetF = 12 - targetH;

  const rows: Row[] = BREWERS.map((b) => ({
    b,
    cap: capacityOf(b, need),
    tasteFit: TASTE_FIT[b.method][taste],
    hGap: Math.abs(b.stats.handling - targetH),
    fGap: Math.abs(b.stats.forgiveness - targetF),
  }));

  const picks: Suggestion[] = [];
  const used = new Set<string>();
  const usedMethods = new Set<BrewMethod>();

  const take = (
    slot: Slot,
    score: (r: Row) => number[],
    restrict?: (r: Row) => boolean
  ) => {
    const cands = rows.filter((r) => !used.has(r.b.id) && (!restrict || restrict(r)));
    const chosen = maxBy(cands, score);
    if (!chosen) return;
    used.add(chosen.b.id);
    usedMethods.add(chosen.b.method);
    picks.push({
      slot,
      brewer: chosen.b,
      why: whyFor(chosen.b, a, chosen.cap),
      tasteWhy: TASTE_WHY[chosen.b.method][taste],
      cap: chosen.cap,
      capNote:
        chosen.cap === "scaled"
          ? `จุ ~${chosen.b.maxWater} ml — แอปจะลดโดส/น้ำให้พอดีกับ ${need} ml`
          : null,
    });
  };

  // A — the most manual control available
  take("MAX_CONTROL", (r) => [
    r.cap === "full" ? 1 : 0,
    r.b.stats.handling,
    r.tasteFit,
    -r.hGap,
  ]);

  // B — closest to the hand you said you have; inside the same ±1 band the
  // more forgiving device wins. The old rule punished a device for being "too
  // forgiving", which is why every Switch / hybrid stayed off the list.
  take("BALANCED", (r) => [
    -r.hGap,
    r.b.stats.forgiveness,
    r.cap === "full" ? 1 : 0,
    r.tasteFit,
  ]);

  // C — the one that forgives the most
  take("MOST_FORGIVING", (r) => [
    r.b.stats.forgiveness,
    r.cap === "full" ? 1 : 0,
    r.tasteFit,
    -Math.max(0, r.hGap - 2),
  ]);

  // D — a different extraction method, matched to what you just tasted.
  // This is the slot that keeps hybrid / pressure / radial in the answer.
  take(
    "ALTERNATE_METHOD",
    (r) => [
      r.tasteFit,
      r.cap === "full" ? 1 : 0,
      -Math.max(0, r.hGap - 2),
      r.b.stats.forgiveness,
    ],
    (r) => !usedMethods.has(r.b.method)
  );

  const relaxed: "capacity" | "taste" | undefined = picks.some((p) => p.cap === "scaled")
    ? "capacity"
    : undefined;

  return { picks, relaxed };
}

// Water-delivery (drain) estimate in seconds — how long the water takes to fall
// through the bed after a pour. Derived from the flow rubric, NOT measured:
// higher flow = faster drain. Parkee to replace with real numbers from his brews.
export function deliveryEstimateSec(b: Brewer | null): number {
  const flow = b?.stats.flow ?? 6;
  return Math.max(15, Math.min(50, Math.round(80 - flow * 6)));
}

export type PlanKind = "pour" | "wait" | "stir" | "press" | "release" | "done";

export type PlanStep = {
  at: string;
  to: string;
  label: string;
  kind: PlanKind;
  /** cumulative water at the end of this step (grams). Omit for non-pour steps. */
  g?: number;
};

export type MethodPlan = {
  bloom: string;
  pours: Pour[];
  steps: PlanStep[];
  total: string;
  note: string;
  variant?: string;
};

export type MethodVariant = { id: string; label: string; note: string };

// AeroPress has several real recipes — the app used to give it a drip timeline
// (Parkee, 2026-12-09). Pick one explicitly instead.
export function variantsOf(b: Brewer | null): MethodVariant[] {
  if (b?.id !== "aeropress") return [];
  return [
    {
      id: "classic",
      label: "CLASSIC",
      note: "ตั้งตรงบนแก้ว · เร็วและง่ายที่สุด · เวลาแช่สั้นกว่า",
    },
    {
      id: "inverted",
      label: "INVERTED",
      note: "คว่ำ · แช่ได้นานกว่าและไม่หยดก่อนกด · ต้องมือนิ่งกว่า",
    },
    {
      id: "flow-control",
      label: "FLOW CONTROL",
      note: "ใช้ cap กั้นน้ำ · ปล่อยเมื่อพร้อม · คุมเวลาแช่ได้แม่นที่สุด",
    },
  ];
}

const poursOf = (steps: PlanStep[]): Pour[] =>
  steps
    .filter((s) => s.kind === "pour" && typeof s.g === "number")
    .map((s) => ({ at: s.at, toG: `${s.g} g` }));

// "m:ss" from seconds — used so a pour window is always long enough to hold the
// water at a realistic rate instead of printing an impossible 6+ g/s step.
function mmss(total: number): string {
  const s = Math.max(0, Math.round(total));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// GX2 V2 — Parkee's field report (2026-12-09, REPORTED, approximate):
// the 3-segment tube drains ~15 s faster than the short setup, and a 3-minute
// pour-over recipe does not fit. Use more, shorter pours instead.
// The numbers below are a STARTING POINT from that report — not a measured spec.
export function methodPlan(
  brewer: Brewer | null,
  r: { doseG: number; waterG: number; total: string },
  variant?: string
): MethodPlan | null {
  if (!brewer) return null;
  const bloomG = Math.round(r.doseG * 2.5);
  const bloom = `${bloomG} g / 30 s`;

  if (brewer.id === "gx2-v2") {
    const at = (p: number) => Math.round(r.waterG * p);
    const steps: PlanStep[] = [
      { at: "0:00", to: "0:30", label: "BLOOM", kind: "pour", g: bloomG },
      { at: "0:30", to: "1:00", label: "POUR 1", kind: "pour", g: at(0.45) },
      { at: "1:00", to: "1:30", label: "POUR 2", kind: "pour", g: at(0.73) },
      { at: "1:30", to: "2:00", label: "FINAL POUR", kind: "pour", g: r.waterG },
      { at: "2:00", to: "2:10", label: "จบกระบวนการ", kind: "done" },
    ];
    return {
      bloom,
      pours: poursOf(steps),
      steps,
      total: "2:00–2:10",
      note:
        "ก้าน 3 ท่อน: ไหลเร็วกว่าเดิม ~15 วิ · เทถี่ขึ้นทุก ~30 วิ ลดช่วงเวลาลง · ไม่ใช้สูตรดริป 3 นาที · อยากหวานขึ้นเพิ่ม pours ได้ แต่ handling สูงขึ้น · ตัวเลขนี้เป็นจุดเริ่มต้นจากคำบอกเล่า ยังไม่ได้วัดหน้างาน",
    };
  }

  if (brewer.id === "mugen-02") {
    const steps: PlanStep[] = [
      { at: "0:00", to: "0:30", label: "BLOOM", kind: "pour", g: bloomG },
      { at: "0:30", to: "1:40", label: "เทครั้งเดียว (ช้า)", kind: "pour", g: r.waterG },
      { at: "1:40", to: "2:30", label: "รอ drawdown", kind: "wait" },
      { at: "2:30", to: "2:45", label: "จบกระบวนการ", kind: "done" },
    ];
    return {
      bloom,
      pours: poursOf(steps),
      steps,
      total: "2:30–2:45",
      note:
        "Mugen ออกแบบมาให้เทครั้งเดียวช้า ๆ · ไม่มีซี่ กระดาษแนบผนัง → ไหลช้า · เวลายังยึดสูตรกลางของแอป รอพี่เทส",
    };
  }

  // hybrid — valve closed = immersion, then release. Clever / Switch / Mugen×Switch.
  if (brewer.method === "hybrid") {
    const stir = brewer.id !== "mugen-switch-02";
    const bloomG = Math.round(r.doseG * 2);
    const rest = Math.max(0, r.waterG - bloomG);
    // pour window long enough for the remaining water at ~5 g/s, rounded up to 5 s
    const pourSec = Math.max(20, Math.ceil(rest / 5 / 5) * 5);
    const pourEnd = 30 + pourSec;
    const stirEnd = stir ? pourEnd + 5 : pourEnd;
    const steepFrom = Math.max(stirEnd, 60);
    const steps: PlanStep[] = [
      { at: "0:00", to: "0:30", label: "BLOOM (วาล์วปิด)", kind: "pour", g: bloomG },
      { at: "0:30", to: mmss(pourEnd), label: "เทน้ำที่เหลือ", kind: "pour", g: r.waterG },
    ];
    if (stir) steps.push({ at: mmss(pourEnd), to: mmss(stirEnd), label: "คน 1 ครั้ง", kind: "stir" });
    steps.push(
      { at: mmss(stirEnd), to: mmss(Math.max(stirEnd + 20, 120)), label: "แช่ (วาล์วปิด)", kind: "wait" },
      {
        at: mmss(Math.max(stirEnd + 20, 120)),
        to: mmss(Math.max(stirEnd + 20, 120) + 60),
        label: "เปิดวาล์ว · ปล่อย",
        kind: "release",
      },
      {
        at: mmss(Math.max(stirEnd + 20, 120) + 60),
        to: mmss(Math.max(stirEnd + 20, 120) + 80),
        label: "จบกระบวนการ",
        kind: "done",
      }
    );
    void steepFrom;
    const last = steps[steps.length - 1];
    return {
      bloom: `${bloomG} g / 30 s`,
      pours: poursOf(steps),
      steps,
      total: `${last.at}–${last.to}`,
      note:
        "ไฮบริด: ปิดวาล์ว → bloom → เทน้ำที่เหลือ → แช่ (แยกเวลาแช่ออกจากเวลาไหลได้) → เปิดวาล์วปล่อย · ช่วงเวลาเทคำนวณให้อยู่ในกรอบ 4–6 g/s · เวลาแช่/ปล่อยเป็น TEAM DEFAULT ยังไม่ได้ชงทดสอบ",
    };
  }

  // pressure — AeroPress. One explicit variant at a time.
  if (brewer.method === "pressure") {
    const v =
      variant === "inverted" || variant === "flow-control" ? variant : "classic";
    const steps: PlanStep[] =
      v === "inverted"
        ? [
            { at: "0:00", to: "0:50", label: "FILL (คว่ำ)", kind: "pour", g: r.waterG },
            { at: "0:50", to: "1:00", label: "คน 10 วิ", kind: "stir" },
            { at: "1:00", to: "2:15", label: "แช่ (คว่ำ)", kind: "wait" },
            { at: "2:15", to: "2:25", label: "พลิก + ประกบถ้วย", kind: "wait" },
            { at: "2:25", to: "2:55", label: "กดช้า ๆ", kind: "press" },
            { at: "2:55", to: "3:10", label: "จบกระบวนการ", kind: "done" },
          ]
        : v === "flow-control"
          ? [
              { at: "0:00", to: "0:50", label: "FILL (cap กั้นน้ำ)", kind: "pour", g: r.waterG },
              { at: "0:50", to: "1:00", label: "คน 10 วิ", kind: "stir" },
              { at: "1:00", to: "1:50", label: "แช่", kind: "wait" },
              { at: "1:50", to: "2:00", label: "ปลด cap", kind: "release" },
              { at: "2:00", to: "2:30", label: "กดช้า ๆ", kind: "press" },
              { at: "2:30", to: "2:45", label: "จบกระบวนการ", kind: "done" },
            ]
          : [
              { at: "0:00", to: "0:50", label: "FILL (ตั้งตรง)", kind: "pour", g: r.waterG },
              { at: "0:50", to: "1:00", label: "คน 10 วิ", kind: "stir" },
              { at: "1:00", to: "1:50", label: "แช่", kind: "wait" },
              { at: "1:50", to: "2:20", label: "กดช้า ๆ", kind: "press" },
              { at: "2:20", to: "2:35", label: "จบกระบวนการ", kind: "done" },
            ];
    const meta = variantsOf(brewer).find((x) => x.id === v);
    return {
      bloom: "— (ไม่มี bloom)",
      pours: poursOf(steps),
      steps,
      total: steps[steps.length - 1].at + "–" + steps[steps.length - 1].to,
      variant: v,
      note: `AeroPress · ${meta?.label ?? v}: ${meta?.note ?? ""} · เวลาเป็น TEAM DEFAULT ยังไม่ผ่านการทดสอบ`,
    };
  }

  // radial — Ceado Hoop: water waits in the outer ring and seeps inward.
  if (brewer.method === "radial") {
    const steps: PlanStep[] = [
      { at: "0:00", to: "1:10", label: "เทลงรางรอบนอก", kind: "pour", g: r.waterG },
      { at: "1:10", to: "4:00", label: "รอซึม (ไม่ต้องแตะ)", kind: "wait" },
      { at: "4:00", to: "4:30", label: "จบกระบวนการ", kind: "done" },
    ];
    return {
      bloom: "— (ไม่มี bloom)",
      pours: poursOf(steps),
      steps,
      total: "4:00–4:30",
      note:
        "Radial: เทครั้งเดียวลงรางรอบนอก น้ำซึมเข้าผงจาก 12 รูด้านข้าง · ไม่ต้องคน ไม่ต้องมี pours · เวลาเป็น TEAM DEFAULT",
    };
  }

  return null;
}

// GX2 only: sweetness sits near the end of a short window, so the correct
// move after a "sweet" tasting is to freeze the recipe — not to push further.
export function dialInSweet(b: Brewer | null): string | null {
  if (b?.id !== "gx2-v2") return null;
  return "หวาน = หยุด: ล็อกสูตรเดิม (dose/ratio/temp/บด/ท่อ 3 ท่อน) · ห้ามเพิ่ม pours หรือยืดเวลา · ชงซ้ำ 2 รอบเพื่อยืนยัน · ถ้าหวานเกิน → +ratio 1 สเต็ป หรือ −1 °C";
}

// What changes when the chosen brewer is not a plain pour-over.
export function methodSteps(b: Brewer): string[] {
  switch (b.method) {
    case "hybrid":
      return [
        "ปิดวาล์ว → ใส่ผง → bloom 30 วิ",
        "เทน้ำที่เหลือ → แช่ต่อจนถึง 2:00 (คน 1 ครั้ง ยกเว้น Mugen×Switch)",
        "เปิดวาล์ว → ปล่อยจนหมด · ไม่ต้องมี pours",
      ];
    case "pressure":
      return [
        "เลือกสูตรก่อน: CLASSIC / INVERTED / FLOW CONTROL (timeline เปลี่ยนตาม)",
        "ใส่ผง + น้ำตาม ratio · คน 10 วิ · แช่ตามสูตรที่เลือก",
        "กดลูกสูบช้า ๆ 20–30 วิ จนสุด อย่ากดกระตุก",
      ];
    case "radial":
      return [
        "ใส่ผง (≤20 g) + กระดาษ disc 62 mm",
        "เทน้ำทั้งหมดลงรางรอบนอกครั้งเดียว",
        "รอ ~4:00 จนหยุด — ไม่ต้องมี pours",
      ];
    case "vacuum-siphon":
      return [
        "ประกอบท่อ 3 ท่อน (สั้น = ช้า, ยาว = เร็ว)",
        "bloom ~30 วิ แล้วเทถี่ขึ้นทุก ~30 วิ — ไม่ใช้สูตรดริป 3 นาที",
        "จบเร็ว ~2:00–2:10 · อยากหวานขึ้นเพิ่ม pours ได้ แต่มือต้องมากขึ้น",
        "ถ้าอยากได้ flat: ถอด cone แล้วใส่ GX2 Flat",
      ];
    default:
      return [];
  }
}

export function bar(n: number, max = 10): string {
  const filled = Math.max(0, Math.min(max, Math.round(n)));
  return "█".repeat(filled) + "░".repeat(max - filled);
}
