"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { BrewFlow, HomeMenu, ProfileList, TasteForm } from "./components/views";
import { BootScreen } from "./components/boot";
import { TreeIntro } from "./components/tree";
import { addProfile, loadIntro, loadProfiles, newProfileId, removeProfile, saveIntro } from "../lib/storage";
import type { Intro } from "../lib/storage";
import type { Level, TasteProfile } from "../lib/foundation";
import type { Brewer } from "../lib/brewers";
import { ImportRecipe } from "./components/share";
import { OraclePick } from "./components/oracle";
import { modeFromSkill, tasteKeyOf, type SkillLevel } from "../lib/oracle";

type View = "home" | "taste" | "brew" | "profiles" | "import" | "oracle";

type OracleRun = { brewer: Brewer; mode: Level; profile: TasteProfile | null };

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [view, setView] = useState<View>("home");
  const [profiles, setProfiles] = useState<TasteProfile[]>([]);
  const [active, setActive] = useState<TasteProfile | null>(null);
  const [phase, setPhase] = useState<"loading" | "boot" | "app">("loading");
  const [intro, setIntro] = useState<Intro | null>(null);
  const [importCode, setImportCode] = useState<string | undefined>(undefined);
  const [pendingImport, setPendingImport] = useState(false);
  const [treeOpen, setTreeOpen] = useState(false);
  const [oracleRun, setOracleRun] = useState<OracleRun | null>(null);

  // the Oracle reads the newest taste profile saved on this device
  const latestProfile = useMemo(
    () =>
      profiles.length === 0
        ? null
        : profiles.reduce((a, b) => (b.createdAt > a.createdAt ? b : a)),
    [profiles]
  );

  // load saved profiles + boot state from this device only
  useEffect(() => {
    (window as unknown as { __JB_READY?: boolean }).__JB_READY = true;
    setProfiles(loadProfiles());
    const saved = loadIntro();
    setIntro(saved);
    setPhase(saved ? "app" : "boot");

    const hash = window.location.hash;
    const at = hash.indexOf("#r=");
    if (at >= 0) {
      setImportCode(hash.slice(at + 3));
      setPendingImport(true);
    } else {
      setTreeOpen(true);
    }
  }, []);

  // never leave a phone stuck on the loading dot if hydration is slow
  useEffect(() => {
    const t = setTimeout(() => {
      setPhase((p) => (p === "loading" ? "boot" : p));
    }, 900);
    return () => clearTimeout(t);
  }, []);

  // a shared link should land on the import screen, even after the intro
  useEffect(() => {
    if (phase === "app" && pendingImport) {
      setView("import");
      setPendingImport(false);
    }
  }, [phase, pendingImport]);

  // digital rain
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const chars = "アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEF";
    const size = 16;
    let drops: number[] = [];
    let raf = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      const cols = Math.ceil(canvas.width / size);
      drops = Array.from({ length: cols }, () => Math.random() * -60);
    };

    const draw = () => {
      ctx.fillStyle = "rgba(0, 0, 0, 0.05)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${size}px monospace`;
      for (let i = 0; i < drops.length; i++) {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillStyle = Math.random() > 0.99 ? "rgba(255, 255, 255, 0.45)" : "rgba(0, 255, 65, 0.55)";
        ctx.fillText(ch, i * size, drops[i] * size);
        if (drops[i] * size > canvas.height && Math.random() > 0.97) drops[i] = 0;
        drops[i] += 0.22;
      }
      raf = requestAnimationFrame(draw);
    };

    resize();
    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  const goHome = () => {
    setActive(null);
    setView("home");
    setTreeOpen(true);
    setOracleRun(null);
  };

  return (
    <div className="crt relative min-h-[100dvh] w-full">
      <canvas ref={canvasRef} className="fixed inset-0 opacity-35" />
      <div className="scanlines pointer-events-none fixed inset-0" />

      <main className="relative z-10 mx-auto w-full max-w-[560px] px-4 py-6 pb-16">
        <header className="mb-5 flex items-center justify-between gap-2 text-[10px] tracking-[0.22em] text-[#00ff41]/45">
          <span className="flex min-w-0 items-center gap-2">
            <span className="hidden sm:inline">JINGLE BREW JAM 3 // 2026</span>
            <span className="shrink-0 rounded border border-[#ffd23f]/60 bg-[#ffd23f]/10 px-1.5 py-0.5 text-[9px] tracking-[0.18em] text-[#ffd23f]">
              v 1.03c--public
            </span>
          </span>
          <span className="max-w-[55%] truncate text-[9px] tracking-[0.15em] text-[#00ff41]/60 sm:max-w-none sm:text-[10px]">
            {intro ? `USER: ${intro.name.toUpperCase()}` : "GUEST"}
          </span>
        </header>

        {phase === "loading" && (
          <div className="card-in text-[11px] text-[#00ff41]/70">
            <span className="animate-pulse">█</span>
            <span className="ml-2 tracking-[0.2em] text-[#00ff41]/40">LOADING…</span>
          </div>
        )}

        {phase === "boot" && (
          <BootScreen
            initialName={intro?.name}
            initialLevel={intro?.level}
            onDone={(name, level) => {
              const next = { name, level, at: Date.now() };
              saveIntro(next);
              setIntro(next);
              setPhase("app");
              if (!pendingImport) setTreeOpen(true);
            }}
            onSkip={() => {
              // remember the skip so the device never asks again
              const guest = intro ?? { name: "GUEST", level: 0, at: Date.now() };
              saveIntro(guest);
              setIntro(guest);
              setPhase("app");
            }}
          />
        )}

        {phase === "app" && (
          <>
            {view === "home" && (
              <>
                {treeOpen ? (
                  <TreeIntro onDone={() => setTreeOpen(false)} />
                ) : (
                  <HomeMenu
                    userName={intro?.name}
                    userLevel={intro?.level}
                    profileCount={profiles.length}
                    onNewTaste={() => setView("taste")}
                    onNewBrew={() => {
                      setActive(null);
                      setView("brew");
                    }}
                    onOracle={() => {
                      setOracleRun(null);
                      setView("oracle");
                    }}
                    onProfiles={() => setView("profiles")}
                    onImport={() => {
                      setImportCode(undefined);
                      setView("import");
                    }}
                    onRename={() => {
                      setTreeOpen(false);
                      setPhase("boot");
                    }}
                  />
                )}
              </>
            )}

            {view === "taste" && (
              <TasteForm
                profiles={profiles}
                onBack={goHome}
                onSaved={(p) => {
                  setProfiles(addProfile(p));
                  setActive(p);
                  setView("brew");
                }}
              />
            )}

            {view === "profiles" && (
              <ProfileList
                profiles={profiles}
                onBack={goHome}
                onPick={(p) => {
                  setActive(p);
                  setView("brew");
                }}
                onDelete={(id) => setProfiles(removeProfile(id))}
              />
            )}

            {view === "brew" && (
              <BrewFlow
                key={active?.id ?? "quick"}
                initialProfile={active}
                profiles={profiles}
                onHome={goHome}
              />
            )}

            {view === "oracle" &&
              (oracleRun ? (
                <BrewFlow
                  key={`oracle-${oracleRun.brewer.id}-${oracleRun.mode}`}
                  initialProfile={oracleRun.profile}
                  initialBrewer={oracleRun.brewer}
                  initialMode={oracleRun.mode}
                  initialPrefs={{
                    taste: tasteKeyOf(oracleRun.profile) ?? "balanced",
                    strength: "medium",
                  }}
                  initialPouring
                  profiles={profiles}
                  onHome={goHome}
                />
              ) : (
                <OraclePick
                  profile={latestProfile}
                  initialSkill={
                    Math.min(5, Math.max(1, Math.round(intro?.level || 3))) as SkillLevel
                  }
                  cups={2}
                  askSkill
                  onDone={(b, skill) =>
                    setOracleRun({
                      brewer: b,
                      mode: modeFromSkill(skill),
                      profile: latestProfile,
                    })
                  }
                  onBack={goHome}
                  backLabel="← กลับหน้าหลัก"
                  onBrowse={() => {
                    setOracleRun(null);
                    setView("brew");
                  }}
                />
              ))}

            {view === "import" && (
              <ImportRecipe
                initialCode={importCode}
                onBack={goHome}
                onSaved={(payload, label) => {
                  if (!payload.profile) return;
                  const saved: TasteProfile = {
                    ...payload.profile,
                    id: newProfileId(),
                    label,
                    createdAt: Date.now(),
                  };
                  setProfiles(addProfile(saved));
                  setActive(saved);
                  setImportCode(undefined);
                  if (typeof window !== "undefined") window.location.hash = "";
                  setView("brew");
                }}
              />
            )}
          </>
        )}

        <footer className="mt-10 text-center text-[9px] tracking-[0.18em] text-[#00ff41]/25">
          JINGLE_TERMINAL · sensory in → foundation recipe out · no server ·{" "}
          <span className="text-[#ffd23f]/45">v 1.03c--public</span>
        </footer>
      </main>
    </div>
  );
}
