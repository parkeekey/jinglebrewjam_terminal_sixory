"use client";

import { useMemo, useState } from "react";
import { brew, SCORE_FIELDS } from "../../lib/foundation";
import { decodeShare, shareLink, type SharePayload } from "../../lib/share";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

function Btn({
  children,
  onClick,
}: {
  children: React.ReactNode;
  onClick?: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="rounded border border-[#00ff41]/30 px-3 py-2 text-[10px] tracking-[0.15em] text-[#00ff41]/80 transition-colors hover:bg-[#00ff41]/10"
    >
      {children}
    </button>
  );
}

/* ---------- share ---------- */

export function ShareBlock({ token }: { token: string }) {
  const [copied, setCopied] = useState<"code" | "link" | null>(null);

  return (
    <div className="mt-5 rounded border border-[#00ff41]/25 p-3">
      <div className="text-[9px] tracking-[0.22em] text-[#00ff41]/45">
        SHARE THIS RECIPE · OFFLINE CODE
      </div>
      <div className="mt-2 select-all break-all rounded bg-[#00ff41]/5 px-3 py-2 text-center text-[13px] tracking-[0.2em] text-[#00ff41]">
        {token}
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        <Btn
          onClick={async () => {
            if (await copyText(token)) {
              setCopied("code");
              setTimeout(() => setCopied(null), 1600);
            }
          }}
        >
          {copied === "code" ? "COPIED ✓" : "COPY CODE"}
        </Btn>
        <Btn
          onClick={async () => {
            if (await copyText(shareLink(token))) {
              setCopied("link");
              setTimeout(() => setCopied(null), 1600);
            }
          }}
        >
          {copied === "link" ? "COPIED ✓" : "COPY LINK"}
        </Btn>
      </div>
      <div className="mt-2 text-[9px] leading-4 text-[#00ff41]/35">
        โค้ดพกสูตรไปกับตัวมันเอง — ปลายทางวางโค้ดแล้วได้สูตรเดียวกัน ไม่ต้องมี server
      </div>
    </div>
  );
}

/* ---------- import ---------- */

export function ImportRecipe({
  initialCode,
  onBack,
  onSaved,
}: {
  initialCode?: string;
  onBack: () => void;
  onSaved: (payload: SharePayload, label: string) => void;
}) {
  const [input, setInput] = useState(initialCode ?? "");
  const [label, setLabel] = useState("SHARED RECIPE");

  const decoded = useMemo(() => (input.trim() ? decodeShare(input) : null), [input]);
  const failed = input.trim().length > 0 && !decoded;
  const recipe = useMemo(
    () => (decoded ? brew(decoded.profile, decoded.prefs, decoded.overrides, decoded.mode) : null),
    [decoded]
  );

  return (
    <div className="card-in">
      <div className="text-[10px] tracking-[0.25em] text-[#00ff41]/50">IMPORT RECIPE</div>
      <h2 className="glow mt-1 text-lg">วางโค้ดสูตร</h2>

      <input
        autoFocus
        value={input}
        onChange={(e) => setInput(e.target.value)}
        placeholder="JB3-XXXX-XXXX-XXXX หรือวางลิงก์"
        className="mt-4 w-full break-all rounded border border-[#00ff41]/30 bg-transparent px-3 py-2.5 text-[12px] tracking-[0.15em] text-[#00ff41] placeholder:text-[#00ff41]/25 focus:border-[#00ff41]/70 focus:outline-none"
      />

      {failed && (
        <div className="mt-2 text-[10px] text-[#ff6b6b]/80">
          โค้ดไม่ถูกต้องหรือพิมพ์ตกหล่น — ลองตรวจอีกครั้ง
        </div>
      )}

      {decoded && recipe && (
        <div className="mt-4">
          <div className="text-[9px] tracking-[0.2em] text-[#00ff41]/45">DECODED</div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-[11px]">
            {[
              ["DOSE", `${recipe.doseG} g`],
              ["WATER", `${recipe.waterG} g`],
              ["RATIO", `1:${recipe.ratio}`],
              ["TEMP", `${recipe.tempC} °C`],
              ["GRIND", recipe.grind],
              ["TOTAL", recipe.total],
            ].map(([k, v]) => (
              <div key={k} className="rounded border border-[#00ff41]/15 px-2 py-1.5">
                <span className="text-[8px] tracking-[0.18em] text-[#00ff41]/40">{k}</span>
                <div className="text-[11px] text-[#00ff41]/85">{v}</div>
              </div>
            ))}
          </div>

          {decoded.profile && (
            <div className="mt-3 space-y-1">
              {SCORE_FIELDS.map((f) => (
                <div key={f.key} className="flex items-center gap-2 text-[10px]">
                  <span className="w-16 shrink-0 text-[#00ff41]/50">{f.label}</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded bg-[#00ff41]/10">
                    <div
                      className="h-full rounded bg-[#00ff41]/80"
                      style={{ width: `${(decoded.profile!.scores[f.key] / 5) * 100}%` }}
                    />
                  </div>
                  <span className="w-3 text-right text-[#00ff41]/60">
                    {decoded.profile!.scores[f.key]}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div className="mt-3 flex flex-wrap gap-1.5">
            {decoded.profile?.descriptors.map((d) => (
              <span
                key={d}
                className="rounded border border-[#00ff41]/25 px-2 py-0.5 text-[9px] tracking-wider text-[#00ff41]/60"
              >
                {d}
              </span>
            ))}
          </div>

          <input
            value={label}
            onChange={(e) => setLabel(e.target.value.slice(0, 24))}
            className="mt-4 w-full rounded border border-[#00ff41]/25 bg-transparent px-3 py-2 text-[12px] text-[#00ff41] focus:border-[#00ff41]/60 focus:outline-none"
          />
          <div className="mt-1 text-[9px] text-[#00ff41]/35">ตั้งชื่อโปรไฟล์ที่จะบันทึก</div>

          <div className="mt-3">
            {decoded.profile ? (
              <Btn onClick={() => onSaved(decoded, label.trim() || "SHARED RECIPE")}>
                [ SAVE AS PROFILE ]
              </Btn>
            ) : (
              <div className="text-[10px] leading-4 text-[#ffcc66]/70">
                สูตรนี้เป็น quick brew ไม่มีโปรไฟล์รส — ดูได้อย่างเดียว ยังบันทึกเป็นโปรไฟล์ไม่ได้
              </div>
            )}
          </div>
        </div>
      )}

      <div className="mt-6">
        <Btn onClick={onBack}>[ BACK ]</Btn>
      </div>
    </div>
  );
}
