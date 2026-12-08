"use client";

import { useEffect, useRef, useState } from "react";
import { BrewFlow, HomeMenu, ProfileList, TasteForm } from "./components/views";
import { addProfile, loadProfiles, removeProfile } from "../lib/storage";
import type { TasteProfile } from "../lib/foundation";

type View = "home" | "taste" | "brew" | "profiles";

export default function Home() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [view, setView] = useState<View>("home");
  const [profiles, setProfiles] = useState<TasteProfile[]>([]);
  const [active, setActive] = useState<TasteProfile | null>(null);

  // load saved profiles from this device only
  useEffect(() => {
    setProfiles(loadProfiles());
  }, []);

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
      ctx.fillStyle = "rgba(0, 0, 0, 0.08)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.font = `${size}px monospace`;
      for (let i = 0; i < drops.length; i++) {
        const ch = chars[Math.floor(Math.random() * chars.length)];
        ctx.fillStyle = Math.random() > 0.985 ? "rgba(255, 255, 255, 0.5)" : "rgba(0, 255, 65, 0.65)";
        ctx.fillText(ch, i * size, drops[i] * size);
        if (drops[i] * size > canvas.height && Math.random() > 0.975) drops[i] = 0;
        drops[i] += 0.78;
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
  };

  return (
    <div className="crt relative min-h-[100dvh] w-full">
      <canvas ref={canvasRef} className="fixed inset-0 opacity-35" />
      <div className="scanlines pointer-events-none fixed inset-0" />

      <main className="relative z-10 mx-auto w-full max-w-[560px] px-4 py-6 pb-16">
        <header className="mb-5 flex items-center justify-between text-[10px] tracking-[0.22em] text-[#00ff41]/45">
          <span>JINGLE BREW JAM 3 // 2026</span>
          <span className="hidden sm:inline">OFFLINE · LOCAL ONLY</span>
        </header>

        {view === "home" && (
          <HomeMenu
            profileCount={profiles.length}
            onNewTaste={() => setView("taste")}
            onNewBrew={() => {
              setActive(null);
              setView("brew");
            }}
            onProfiles={() => setView("profiles")}
          />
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

        <footer className="mt-10 text-center text-[9px] tracking-[0.18em] text-[#00ff41]/25">
          JINGLE_TERMINAL · sensory in → foundation recipe out · no server
        </footer>
      </main>
    </div>
  );
}
