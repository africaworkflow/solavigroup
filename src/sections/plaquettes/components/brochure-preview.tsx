"use client";

import { useEffect, useRef, useState } from "react";

const PAGE_W = 794;
const PAGE_H = 1123;
const GAP = 24;

/**
 * Aperçu d'une plaquette : le HTML même du PDF, affiché réduit à la largeur disponible
 * (SPEC §6 : un seul gabarit pour l'aperçu et le PDF). S'adapte au téléphone comme à l'ordinateur.
 */
export function BrochurePreview({ html, pages = 4, title }: { html: string; pages?: number; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / PAGE_W)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const fullHeight = pages * PAGE_H + (pages - 1) * GAP;

  return (
    <div ref={box} style={{ width: "100%", height: fullHeight * scale, overflow: "hidden" }}>
      <iframe
        title={title}
        srcDoc={html}
        sandbox="allow-same-origin"
        scrolling="no"
        style={{
          width: PAGE_W,
          height: fullHeight,
          border: 0,
          transform: `scale(${scale})`,
          transformOrigin: "0 0",
          background: "transparent",
          display: "block",
        }}
      />
    </div>
  );
}
