"use client";

import React, { useEffect, useState } from "react";

interface FiberNode {
  type?: { displayName?: string; name?: string } | string;
  _debugSource?: { fileName?: string; lineNumber?: number; columnNumber?: number };
  _debugOwner?: FiberNode | null;
  return?: FiberNode | null;
}

function getReactContext(el: HTMLElement) {
  const fiberKey = Object.keys(el).find(
    (k) => k.startsWith("__reactFiber$") || k.startsWith("__reactInternalInstance$")
  );
  if (!fiberKey) return { components: [] as string[], source: "", stackText: "" };

  let fiber: FiberNode | null = (el as unknown as Record<string, FiberNode>)[fiberKey] || null;
  const components: string[] = [];
  const stackParts: string[] = [];
  let source = "";

  while (fiber) {
    const name =
      typeof fiber.type === "function" || typeof fiber.type === "object"
        ? (fiber.type as { displayName?: string; name?: string })?.displayName ||
          (fiber.type as { displayName?: string; name?: string })?.name
        : "";

    const loc = fiber._debugSource?.fileName
      ? `${fiber._debugSource.fileName.replace(/\\/g, "/")}:${fiber._debugSource.lineNumber ?? 1}:${fiber._debugSource.columnNumber ?? 1}`
      : "";

    if (!source && loc) {
      source = loc;
    }

    if (name && !name.startsWith("_")) {
      if (components[components.length - 1] !== name) {
        components.push(name);
      }
      stackParts.push(loc ? `${name} (at ${loc})` : name);
    }

    fiber = fiber._debugOwner || fiber.return || null;
    if (components.length >= 6) break;
  }

  return {
    components,
    source,
    stackText: stackParts.join(" in "),
  };
}

function buildPayload(
  base: {
    source: string;
    components: string[];
    stackText: string;
    tagLabel: string;
    htmlSnippet: string;
  },
  comment: string
) {
  return [
    "### Target UI Element",
    base.source ? `- **Source:** \`${base.source}\`` : "- **Source:** (not exposed on leaf node)",
    base.components.length ? `- **Components:** ${base.components.join(" > ")}` : null,
    base.stackText ? `- **Stack:** \`${base.stackText}\`` : null,
    `- **Tag:** \`${base.tagLabel}\``,
    comment.trim() ? `- **Comment / Instruction:** ${comment.trim()}` : null,
    "```html",
    base.htmlSnippet,
    "```",
  ]
    .filter(Boolean)
    .join("\n");
}

export function DevGrabButton() {
  const [active, setActive] = useState(false);
  const [comment, setComment] = useState("");
  const [copied, setCopied] = useState(false);
  const [grabbed, setGrabbed] = useState<{
    source: string;
    components: string[];
    stackText: string;
    tagLabel: string;
    htmlSnippet: string;
  } | null>(null);

  const payload = grabbed ? buildPayload(grabbed, comment) : null;

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  useEffect(() => {
    if (!active) return;

    const highlight = document.createElement("div");
    Object.assign(highlight.style, {
      position: "fixed",
      pointerEvents: "none",
      zIndex: "99998",
      border: "2px solid #00ff66",
      background: "rgba(0, 255, 102, 0.14)",
      borderRadius: "4px",
      display: "none",
    });
    document.body.appendChild(highlight);

    const updateBox = (target: HTMLElement) => {
      if (target.closest("[data-dev-grab-ui]")) {
        highlight.style.display = "none";
        return;
      }
      const rect = target.getBoundingClientRect();
      Object.assign(highlight.style, {
        display: "block",
        top: `${rect.top}px`,
        left: `${rect.left}px`,
        width: `${rect.width}px`,
        height: `${rect.height}px`,
      });
    };

    const onMove = (e: PointerEvent) => {
      if (e.target instanceof HTMLElement) updateBox(e.target);
    };

    const onSelect = async (e: MouseEvent) => {
      const target = e.target;
      if (!(target instanceof HTMLElement) || target.closest("[data-dev-grab-ui]")) return;

      e.preventDefault();
      e.stopPropagation();

      const { components, source, stackText } = getReactContext(target);
      const tagLabel = `<${target.tagName.toLowerCase()}${target.id ? `#${target.id}` : ""}>`;
      const htmlSnippet = target.outerHTML.slice(0, 800);

      const info = { source, components, stackText, tagLabel, htmlSnippet };
      setGrabbed(info);
      setComment("");
      setActive(false);
      await copyText(buildPayload(info, ""));
    };

    document.addEventListener("pointermove", onMove, true);
    document.addEventListener("click", onSelect, true);

    return () => {
      document.removeEventListener("pointermove", onMove, true);
      document.removeEventListener("click", onSelect, true);
      highlight.remove();
    };
  }, [active]);

  if (process.env.NODE_ENV !== "development") return null;

  return (
    <div
      data-dev-grab-ui="true"
      style={{
        position: "fixed",
        bottom: 14,
        right: 14,
        zIndex: 99999,
        fontFamily: "monospace",
        fontSize: 12,
      }}
    >
      {grabbed && payload && (
        <div
          style={{
            marginBottom: 8,
            width: 330,
            maxWidth: "92vw",
            background: "#0a0f0a",
            color: "#00ff66",
            border: "1px solid #00ff66",
            borderRadius: 6,
            padding: 10,
            boxShadow: "0 8px 24px rgba(0,0,0,0.75)",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <strong>{copied ? "COPIED + COMMENT READY" : "SELECT OR COPY BELOW"}</strong>
            <button
              type="button"
              onClick={() => {
                setGrabbed(null);
                setComment("");
              }}
              style={{ background: "none", border: "none", color: "#ff6666", cursor: "pointer" }}
            >
              [X]
            </button>
          </div>

          <input
            type="text"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Add comment for OpenCode / Strata..."
            style={{
              width: "100%",
              marginBottom: 6,
              background: "#061109",
              color: "#e8ffef",
              border: "1px solid #2b7a43",
              borderRadius: 4,
              fontSize: 11,
              padding: "6px 8px",
            }}
          />

          <div style={{ display: "flex", gap: 6, marginBottom: 6 }}>
            <button
              type="button"
              onClick={() => copyText(payload)}
              style={{
                flex: 1,
                background: "#00ff66",
                color: "#051008",
                border: "none",
                borderRadius: 4,
                padding: "5px 8px",
                fontWeight: 700,
                fontSize: 11,
                cursor: "pointer",
              }}
            >
              COPY WITH COMMENT
            </button>
            <a
              href={`http://${typeof window !== "undefined" ? window.location.hostname : "100.87.136.79"}:8095`}
              target="_blank"
              rel="noreferrer"
              style={{
                background: "#122618",
                color: "#9effb8",
                border: "1px solid #2b7a43",
                borderRadius: 4,
                padding: "5px 8px",
                fontWeight: 700,
                fontSize: 11,
                textDecoration: "none",
              }}
            >
              PINPOINTER
            </a>
          </div>

          <textarea
            readOnly
            value={payload}
            onFocus={(e) => e.currentTarget.select()}
            rows={6}
            style={{
              width: "100%",
              background: "#050805",
              color: "#ccffdd",
              border: "1px solid #1f4d2e",
              fontSize: 11,
              padding: 6,
              resize: "none",
            }}
          />
        </div>
      )}

      <button
        type="button"
        onClick={() => {
          setGrabbed(null);
          setActive((prev) => !prev);
        }}
        style={{
          background: active ? "#00ff66" : "#0d140d",
          color: active ? "#050805" : "#00ff66",
          border: "1px solid #00ff66",
          borderRadius: 999,
          padding: "8px 14px",
          fontWeight: 700,
          cursor: "pointer",
          boxShadow: "0 4px 14px rgba(0,0,0,0.6)",
        }}
      >
        {active ? "TAP ELEMENT..." : "DEV GRAB"}
      </button>
    </div>
  );
}
