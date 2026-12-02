"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./live-preview.module.css";

const PAGE_W = 794;
const PAGE_H = 1123;
const PAGE_NAMES = ["Couverture", "La proposition", "Le programme", "L’équipe"];

/**
 * Aperçu en direct d'une page de la plaquette (écran 5). Le document est le HTML même du PDF ;
 * à chaque modification seul le contenu de la page est remplacé (polices et styles restent chargés),
 * pour un rafraîchissement sans clignotement.
 */
export function LivePreview({
  html,
  page,
  onPageChange,
  onTitleLines,
}: {
  html: string;
  page: number;
  onPageChange: (page: number) => void;
  /** Lignes du titre de couverture, mesurées dans l'aperçu (même règle qu'à l'étape 4). */
  onTitleLines?: (lines: number) => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [initialHtml] = useState(html);
  const [scale, setScale] = useState(0.4);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / PAGE_W)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const latest = useRef(html);
  const loaded = useRef(false);

  /** Remplace le corps du document chargé par celui du HTML le plus récent. */
  const applyLatest = () => {
    const doc = frame.current?.contentDocument;
    if (!loaded.current || !doc?.body) return;
    const body = /<body[^>]*>([\s\S]*)<\/body>/i.exec(latest.current)?.[1];
    if (body !== undefined && doc.body.innerHTML !== body) doc.body.innerHTML = body;
    // Mesure après chargement des polices : la largeur des lettres décide des coupures.
    if (onTitleLines) {
      doc.fonts.ready.then(() => {
        const title = doc.querySelector<HTMLElement>('[data-check="cover-title"]');
        if (!title) return;
        const lineHeight = parseFloat(doc.defaultView!.getComputedStyle(title).lineHeight);
        if (lineHeight) onTitleLines(Math.round(title.offsetHeight / lineHeight));
      });
    }
  };

  useEffect(() => {
    latest.current = html;
    applyLatest();
    // applyLatest lit les références à jour ; seul un nouveau HTML doit relancer l'effet.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [html]);

  return (
    <div>
      <div className={styles.head}>
        <p className={styles.label}>Aperçu en direct</p>
        <p className={styles.count}>
          Page {page} sur 4
        </p>
      </div>
      <div ref={box} className={styles.viewport} style={{ height: PAGE_H * scale }}>
        <iframe
          ref={frame}
          title={`Aperçu de la page ${page} : ${PAGE_NAMES[page - 1]}`}
          srcDoc={initialHtml}
          onLoad={() => {
            loaded.current = true;
            applyLatest();
          }}
          sandbox="allow-same-origin"
          scrolling="no"
          tabIndex={-1}
          className={styles.frame}
          style={{
            height: PAGE_H * 4,
            transform: `scale(${scale}) translateY(${-(page - 1) * PAGE_H}px)`,
          }}
        />
      </div>
      <div className={styles.pages} role="group" aria-label="Page affichée">
        {PAGE_NAMES.map((name, i) => (
          <button
            key={name}
            type="button"
            className={styles.pageButton}
            aria-pressed={page === i + 1}
            aria-label={`Page ${i + 1} : ${name}`}
            onClick={() => onPageChange(i + 1)}
          >
            <span className={styles.pageNumber}>{i + 1}</span>
            <span className={styles.pageName}>{name}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

/** Une page de la plaquette, réduite à la largeur disponible (écran 7). */
export function PageFrame({ html, page, title }: { html: string; page: number; title: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.25);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setScale(Math.min(1, entry.contentRect.width / PAGE_W)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={box} className={styles.viewport} style={{ height: PAGE_H * scale }}>
      <iframe
        title={title}
        srcDoc={html}
        sandbox="allow-same-origin"
        scrolling="no"
        tabIndex={-1}
        className={styles.frame}
        style={{ height: PAGE_H * 4, transform: `scale(${scale}) translateY(${-(page - 1) * PAGE_H}px)` }}
      />
    </div>
  );
}
