"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { formatSurface } from "../templates/owner/format";
import type { OwnerBrochureData } from "../templates/owner/schema";
import { fileUrl } from "../visuals";
import { renderPlanSvg } from "./render-plan";
import { tracedSurface, type PlanData, type Pt } from "./types";
import styles from "./plan-panel.module.css";

type Status = "idle" | "uploading" | "reading" | "done" | "error";
type Reading = { id: string; status: "pending" | "done" | "error"; error: string | null; startedAt: string } | null;
type FieldKey = "lot" | "land_title" | "surface_m2";

const POLL_MS = 4000;
/** Au-delà, la photo est réduite dans le navigateur avant l'envoi (3000 px suffisent pour lire les cotes). */
const MAX_UPLOAD_BYTES = 8_000_000;

async function shrinkIfLarge(file: File): Promise<Blob> {
  if (file.size <= MAX_UPLOAD_BYTES) return file;
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const ratio = Math.min(1, 3000 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * ratio);
    canvas.height = Math.round(bitmap.height * ratio);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((r) => canvas.toBlob((b) => r(b ?? file), "image/jpeg", 0.92));
  } catch {
    return file;
  }
}

/**
 * Page 2, « Plan de situation » (SPEC §7) : import du plan cadastral, lecture automatique en tâche de fond,
 * plan redessiné, valeurs lues reportées dans les champs vides, correction du tracé.
 */
export function PlanPanel({
  brochureId,
  initialPlan,
  data,
  onPlanApplied,
  onFillFields,
}: {
  brochureId: string;
  initialPlan: PlanData | null;
  data: Pick<OwnerBrochureData, FieldKey>;
  /** Le dessin du plan est le nouveau visuel de la page 2. */
  onPlanApplied: (page2FileId: string, plan: PlanData) => void;
  /** Reporte des valeurs lues dans les champs de l'étape 2. */
  onFillFields: (values: Partial<Pick<OwnerBrochureData, FieldKey>>) => void;
}) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [plan, setPlan] = useState<PlanData | null>(initialPlan);
  const [status, setStatus] = useState<Status>(initialPlan ? "done" : "idle");
  const [error, setError] = useState("");
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [editing, setEditing] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const dataRef = useRef(data);
  const statusRef = useRef(status);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);
  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  /** À la fin d'une lecture : les valeurs lues remplissent les champs encore vides, sans rien écraser. */
  const fillEmpty = useCallback(
    (p: PlanData) => {
      const d = dataRef.current;
      const fill: Partial<Pick<OwnerBrochureData, FieldKey>> = {};
      if (!d.lot.trim() && p.text.lot) fill.lot = p.text.lot;
      if (!d.land_title.trim() && p.text.landTitle) fill.land_title = p.text.landTitle;
      if (d.surface_m2 === null && p.text.surfaceM2 !== null) fill.surface_m2 = p.text.surfaceM2;
      if (Object.keys(fill).length) onFillFields(fill);
    },
    [onFillFields],
  );

  const check = useCallback(async () => {
    const res = await fetch(`/plaquettes/${brochureId}/plan`, { cache: "no-store" });
    if (!res.ok) return;
    const body: { reading: Reading; plan: PlanData | null; page2FileId: string | null } = await res.json();
    const r = body.reading;
    if (!r) return;
    if (r.status === "pending") {
      setStatus("reading");
      setElapsed(Math.round((Date.now() - new Date(r.startedAt).getTime()) / 1000));
    } else if (r.status === "error") {
      setStatus("error");
      setError(r.error ?? "La lecture n’a pas abouti.");
    } else if (r.status === "done" && body.plan && body.page2FileId) {
      // Lecture terminée pendant qu'on attendait : le plan devient le visuel de la page 2.
      if (statusRef.current === "reading") {
        fillEmpty(body.plan);
        onPlanApplied(body.page2FileId, body.plan);
      }
      setStatus("done");
      setPlan(body.plan);
    }
  }, [brochureId, fillEmpty, onPlanApplied]);

  // Une lecture peut être en cours (lancée avant d'arriver sur la page) : on suit son avancement.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    check();
  }, [check]);
  useEffect(() => {
    if (status !== "reading") return;
    const timer = setInterval(check, POLL_MS);
    return () => clearInterval(timer);
  }, [status, check]);

  async function upload(file: File) {
    setLastFile(file);
    setStatus("uploading");
    setError("");
    try {
      const body = new FormData();
      body.set("file", await shrinkIfLarge(file), file.name);
      const res = await fetch(`/plaquettes/${brochureId}/plan`, { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "La lecture n’a pas pu être lancée.");
      setElapsed(0);
      setStatus("reading");
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error && e.message !== "Failed to fetch" ? e.message : "La connexion a été interrompue pendant l’envoi.");
    }
  }

  const picker = (
    <input
      ref={input}
      id={inputId}
      type="file"
      accept="image/*"
      className="visually-hidden"
      onChange={(e) => {
        const f = e.target.files?.[0];
        e.target.value = "";
        if (f) upload(f);
      }}
    />
  );
  const pickButton = (label: string, primary = false) => (
    <label
      htmlFor={inputId}
      role="button"
      tabIndex={0}
      className={`btn ${primary ? "btn--secondary" : "btn--link"} btn--compact`}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}
    >
      {label}
    </label>
  );

  if (status === "uploading" || status === "reading") {
    return (
      <div className={styles.waiting} role="status" aria-live="polite">
        {picker}
        <span className={styles.spinner} aria-hidden="true" />
        <div>
          <p className={styles.waitingTitle}>{status === "uploading" ? "Envoi du plan…" : "Lecture du plan en cours…"}</p>
          <p className={styles.muted}>
            Environ deux minutes{status === "reading" && elapsed > 5 ? ` (depuis ${elapsed} s)` : ""}. Vous pouvez
            continuer ailleurs : le plan apparaîtra ici et en page 2 dès qu’il sera prêt.
          </p>
        </div>
      </div>
    );
  }

  if (status === "done" && plan) {
    const svg = renderPlanSvg(plan);
    const traced = tracedSurface(plan);
    const rows: { key: FieldKey; label: string; read: string | null; current: string; value: string | number | null }[] = [
      { key: "lot", label: "Lot", read: plan.text.lot, current: data.lot, value: plan.text.lot },
      {
        key: "surface_m2",
        label: "Surface",
        read: plan.text.surfaceM2 !== null ? formatSurface(plan.text.surfaceM2) : null,
        current: data.surface_m2 !== null ? formatSurface(data.surface_m2) : "",
        value: plan.text.surfaceM2,
      },
      { key: "land_title", label: "Titre foncier", read: plan.text.landTitle, current: data.land_title, value: plan.text.landTitle },
    ];

    return (
      <div className={styles.result}>
        {picker}
        {editing ? (
          <PlanEditor
            brochureId={brochureId}
            plan={plan}
            onCancel={() => setEditing(false)}
            onSaved={(p, fileId) => {
              setPlan(p);
              setEditing(false);
              onPlanApplied(fileId, p);
            }}
          />
        ) : (
          // Dessin produit par le système (pas de contenu saisi) : affiché en image.
          // eslint-disable-next-line @next/next/no-img-element
          <img className={styles.drawing} src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} alt="Plan de situation redessiné" />
        )}
        <div className={styles.body}>
          <div className={styles.statusRow}>
            <p className={`notice notice--ok ${styles.statusText}`}>
              {plan.corrected ? "Tracé repris à la main" : "Parcelle repérée automatiquement"}
            </p>
            {!editing && (
              <button type="button" className="btn btn--link btn--compact" onClick={() => setEditing(true)}>
                Corriger le tracé
              </button>
            )}
          </div>
          <div className={styles.values}>
            {rows.map((r) => (
              <div key={r.key} className={styles.value}>
                <p className={styles.valueLabel}>{r.label}</p>
                <p className={styles.valueRead}>{r.read ?? "Illisible"}</p>
                {r.read && r.current && r.current !== r.read && (
                  <p className={styles.diff}>
                    Votre saisie : {r.current}.{" "}
                    <button
                      type="button"
                      className={styles.inlineLink}
                      onClick={() => onFillFields({ [r.key]: r.value } as Partial<Pick<OwnerBrochureData, FieldKey>>)}
                    >
                      Utiliser la valeur lue
                    </button>
                  </p>
                )}
              </div>
            ))}
          </div>
          <p className={styles.muted}>
            Ces valeurs lues sur le plan complètent les champs de l’étape 2 laissés vides ; elles n’en remplacent aucun.
            {traced ? ` Surface du tracé : environ ${Math.round(traced)} m².` : ""}
          </p>
          {plan.remarks && (
            <details className={styles.remarks}>
              <summary>Ce que la lecture signale</summary>
              <p>{plan.remarks}</p>
            </details>
          )}
          <div>{pickButton("Importer un autre plan")}</div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.slot}>
      {picker}
      <div className={styles.drop}>
        <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--forest)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M7 3h7l5 5v13H7z" />
          <path d="M14 3v5h5" />
        </svg>
        <span className={styles.dropText}>
          Photo ou scan du plan cadastral, bien à plat et lisible. Le système repère la parcelle et redessine le plan
          aux couleurs de la charte.
        </span>
        {pickButton("Choisir le plan", true)}
      </div>
      {status === "error" && (
        <div className={styles.error} role="alert">
          <p className="notice">{error}</p>
          {lastFile && (
            <button type="button" className="btn btn--secondary btn--compact" onClick={() => upload(lastFile)}>
              Réessayer
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * « Corriger le tracé » : le plan importé avec le contour par-dessus ; on fait glisser les coins
 * (ou on les déplace au clavier avec les flèches) pour suivre le trait épais.
 */
function PlanEditor({
  brochureId,
  plan,
  onCancel,
  onSaved,
}: {
  brochureId: string;
  plan: PlanData;
  onCancel: () => void;
  onSaved: (plan: PlanData, page2FileId: string) => void;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [points, setPoints] = useState<Pt[]>(plan.parcel);
  const [drag, setDrag] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Cadrage autour de la parcelle, assez large pour voir les limites voisines.
  const xs = plan.parcel.map((p) => p.x);
  const ys = plan.parcel.map((p) => p.y);
  const span = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  const pad = span * 0.9;
  const vb = {
    x: Math.max(0, Math.min(...xs) - pad),
    y: Math.max(0, Math.min(...ys) - pad),
    w: Math.min(plan.width, Math.max(...xs) - Math.min(...xs) + pad * 2),
    h: Math.min(plan.height, Math.max(...ys) - Math.min(...ys) + pad * 2),
  };
  const r = span / 22;

  const toSvg = (e: React.PointerEvent) => {
    const svg = svgRef.current!;
    const pt = svg.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    const m = svg.getScreenCTM();
    if (!m) return null;
    const p = pt.matrixTransform(m.inverse());
    return { x: Math.max(0, Math.min(plan.width, p.x)), y: Math.max(0, Math.min(plan.height, p.y)) };
  };

  async function save() {
    setSaving(true);
    setError("");
    try {
      const res = await fetch(`/plaquettes/${brochureId}/plan`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ parcel: points }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "Le tracé n’a pas pu être enregistré.");
      onSaved(json.plan, json.page2FileId);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Le tracé n’a pas pu être enregistré.");
      setSaving(false);
    }
  }

  return (
    <div className={styles.editor}>
      <p className={styles.muted}>
        Faites glisser les coins pour suivre le trait épais de la parcelle. Au clavier : Tab pour choisir un coin,
        flèches pour le déplacer.
      </p>
      <svg
        ref={svgRef}
        className={styles.editorCanvas}
        viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
        onPointerMove={(e) => {
          if (drag === null) return;
          const p = toSvg(e);
          if (p) setPoints((pts) => pts.map((q, i) => (i === drag ? p : q)));
        }}
        onPointerUp={() => setDrag(null)}
        onPointerLeave={() => setDrag(null)}
      >
        <image href={fileUrl(plan.sourceFileId)} x="0" y="0" width={plan.width} height={plan.height} />
        <polygon
          points={points.map((p) => `${p.x},${p.y}`).join(" ")}
          fill="rgba(34,45,39,.25)"
          stroke="#B67E69"
          strokeWidth={r / 3}
          strokeLinejoin="round"
        />
        {points.map((p, i) => (
          <circle
            key={i}
            cx={p.x}
            cy={p.y}
            r={r}
            className={styles.handle}
            tabIndex={0}
            role="slider"
            aria-label={`Coin ${i + 1} de la parcelle`}
            aria-valuetext={`${Math.round(p.x)}, ${Math.round(p.y)}`}
            onPointerDown={(e) => {
              (e.target as Element).setPointerCapture(e.pointerId);
              setDrag(i);
            }}
            onKeyDown={(e) => {
              const step = e.shiftKey ? 5 : 1;
              const d = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key];
              if (!d) return;
              e.preventDefault();
              setPoints((pts) => pts.map((q, j) => (j === i ? { x: q.x + d[0], y: q.y + d[1] } : q)));
            }}
          />
        ))}
      </svg>
      {error && (
        <p className="notice" role="alert">
          {error}
        </p>
      )}
      <div className={styles.editorActions}>
        <button type="button" className="btn btn--secondary btn--compact" disabled={saving} onClick={save}>
          {saving ? "Enregistrement…" : "Enregistrer le tracé"}
        </button>
        <button type="button" className="btn btn--link btn--compact" onClick={() => setPoints(plan.parcel)}>
          Revenir au tracé lu
        </button>
        <button type="button" className="btn btn--link btn--compact" onClick={onCancel}>
          Annuler
        </button>
      </div>
    </div>
  );
}
