"use client";

import { useEffect, useRef, useState } from "react";

const BOOT_LINES = [
  "JINGLE_TERMINAL",
  "AI coffee system is online <<<",
  "",
  "JINGLE BREW JAM 2026",
  "Sixory Introvery Speciality Coffee Phuket",
  "Blacklistbrewer AI team",
];

const LEVELS = [
  { n: 1, label: "BEGINNER", th: "เพิ่งเริ่ม" },
  { n: 2, label: "CASUAL", th: "ดื่มบ้าง" },
  { n: 3, label: "HOME BREWER", th: "ต้มเองที่บ้าน" },
  { n: 4, label: "ADVANCED", th: "คุมตัวแปรได้" },
  { n: 5, label: "PRO", th: "มืออาชีพ" },
];

const TOTAL = BOOT_LINES.reduce((sum, line) => sum + line.length + 1, 0);

type Stage = "typing" | "name" | "level" | "ready";

export function BootScreen({
  onDone,
  onSkip,
  initialName,
  initialLevel,
}: {
  onDone: (name: string, level: number) => void;
  onSkip: () => void;
  initialName?: string;
  initialLevel?: number;
}) {
  const [chars, setChars] = useState(0);
  const [stage, setStage] = useState<Stage>("typing");
  const [name, setName] = useState(initialName ?? "");
  const [level, setLevel] = useState<number | null>(initialLevel && initialLevel > 0 ? initialLevel : null);
  const promptRef = useRef<HTMLDivElement | null>(null);

  // on a small phone the form can start below the fold — bring it into view
  useEffect(() => {
    if (stage === "typing") return;
    promptRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [stage]);

  // typewriter
  useEffect(() => {
    if (stage !== "typing") return;
    if (chars >= TOTAL) {
      const t = setTimeout(() => setStage("name"), 480);
      return () => clearTimeout(t);
    }
    // uneven, snow-like rhythm: never perfectly regular
    const delay = 55 + ((chars * 37) % 70);
    const t = setTimeout(() => setChars((c) => c + 1), delay);
    return () => clearTimeout(t);
  }, [chars, stage]);

  // "ready" holds for a beat, then hands over to the app
  // (onDone is held in a ref so a parent re-render can never restart this timer)
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  }, [onDone]);

  useEffect(() => {
    if (stage !== "ready" || level === null) return;
    const t = setTimeout(() => onDoneRef.current(name.trim() || "GUEST", level), 1200);
    return () => clearTimeout(t);
  }, [stage, level, name]);

  let remain = chars;
  const rendered = BOOT_LINES.map((line) => {
    if (remain <= 0) return "";
    const shown = line.slice(0, remain);
    remain -= line.length + 1;
    return shown;
  });

  const submitName = () => {
    if (stage !== "name") return;
    setStage("level");
  };

  const pickLevel = (n: number) => {
    setLevel(n);
    setStage("ready");
  };

  return (
    <div className="card-in font-mono">
      <div className="mb-4 flex items-center justify-between text-[9px] tracking-[0.25em] text-[#00ff41]/40">
        <span>BOOT SEQUENCE · v4</span>
        <button
          onClick={onSkip}
          className="rounded border border-[#00ff41]/25 px-2 py-1 tracking-widest text-[#00ff41]/60 transition-colors hover:bg-[#00ff41]/10"
        >
          SKIP ⏵
        </button>
      </div>

      <div
        className="space-y-1.5 text-[13px] leading-6"
        onClick={() => {
          if (stage === "typing") setChars(TOTAL);
        }}
        title={stage === "typing" ? "แตะเพื่อข้ามการพิมพ์" : undefined}
      >
        {BOOT_LINES.map((line, i) => {
          const text = rendered[i];
          if (!text) return null;
          const isTyping = text.length < line.length;
          const isHero = i === 0;
          return (
            <div
              key={i}
              className={
                isHero
                  ? "glow text-xl tracking-[0.12em]"
                  : i === 1
                    ? "text-[12px] text-[#00ff41]/85"
                    : i === 3
                      ? "text-[13px] tracking-[0.18em] text-[#00ff41]"
                      : "text-[10px] tracking-[0.14em] text-[#00ff41]/45"
              }
            >
              {text}
              {isTyping && <span className="animate-pulse">█</span>}
            </div>
          );
        })}
        {stage === "typing" && chars >= TOTAL && (
          <div className="text-[13px]">
            <span className="animate-pulse">█</span>
          </div>
        )}
      </div>

      {stage !== "typing" && (
        <div ref={promptRef} className="mt-6 border-t border-[#00ff41]/15 pt-4">
          <div className="text-[12px] text-[#00ff41]/70">
            What is your name :
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitName();
            }}
          >
            <input
              autoFocus
              value={name}
              disabled={stage !== "name"}
              onChange={(e) => setName(e.target.value.slice(0, 24))}
              placeholder="พิมพ์ชื่อของคุณ"
              className="mt-2 w-full border-b border-[#00ff41]/30 bg-transparent pb-1 text-[15px] text-[#00ff41] placeholder:text-[#00ff41]/25 focus:border-[#00ff41]/70 focus:outline-none disabled:opacity-50"
            />
            {stage === "name" && (
              <div className="mt-2 text-[10px] tracking-wider text-[#00ff41]/40">
                กด ENTER เพื่อไปต่อ · ไม่เก็บข้อมูลออกจากเครื่องนี้
              </div>
            )}
          </form>

          {(stage === "level" || stage === "ready") && (
            <div className="mt-5">
              <div className="text-[12px] text-[#00ff41]/70">
                คุณมีระดับความเชี่ยวชาญในกาแฟแค่ไหน :
              </div>
              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {LEVELS.map((l) => {
                  const active = level === l.n;
                  return (
                    <button
                      key={l.n}
                      disabled={stage !== "level"}
                      onClick={() => pickLevel(l.n)}
                      className={`rounded border px-3 py-2 text-left text-[11px] tracking-wider transition-colors disabled:cursor-default ${
                        active
                          ? "border-[#00ff41] bg-[#00ff41]/20 text-[#00ff41]"
                          : "border-[#00ff41]/25 text-[#00ff41]/65 hover:bg-[#00ff41]/10"
                      }`}
                    >
                      {l.n} · {l.label}
                      <span className="mt-0.5 block text-[9px] normal-case tracking-normal text-[#00ff41]/40">
                        {l.th}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {stage === "ready" && (
            <div className="mt-5 text-[12px] leading-5 text-[#ffcc66]/85">
              คุณพร้อมที่จะสัมผัสกับยุค AI ในกาแฟแล้ว
              <div className="mt-3">
                <button
                  onClick={() => onDone(name.trim() || "GUEST", level ?? 1)}
                  className="animate-pulse rounded border border-[#00ff41]/40 bg-[#00ff41]/5 px-4 py-2 text-[11px] tracking-[0.2em] text-[#00ff41]/85"
                >
                  [ ENTER TERMINAL ▸ ]
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
