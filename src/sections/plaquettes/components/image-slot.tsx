"use client";

import { useId, useRef, useState } from "react";
import { fileUrl } from "../visuals";
import styles from "./visual-form.module.css";

/** Côté le plus long envoyé au serveur : les photos de téléphone (12 Mpx et plus) sont réduites avant l'envoi. */
const CLIENT_MAX = 2400;

/** Réduit une image dans le navigateur, pour un envoi léger même sur une connexion mobile. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const ratio = Math.min(1, CLIENT_MAX / Math.max(bitmap.width, bitmap.height));
    if (ratio === 1 && file.size < 4_000_000) return file;
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * ratio);
    canvas.height = Math.round(bitmap.height * ratio);
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b ?? file), "image/jpeg", 0.9));
  } catch {
    // Format que le navigateur ne sait pas lire : le serveur tentera sa chance.
    return file;
  }
}

/**
 * Un emplacement d'image (couverture ou page 2) : zone de dépôt, envoi, aperçu, légende.
 * L'import reste toujours possible ; un échec est dit en une phrase, avec « Réessayer ».
 */
export function ImageSlot({
  brochureId,
  slot,
  fileId,
  onFileChange,
  aspect,
  hint,
  children,
}: {
  brochureId: string;
  slot: "cover" | "page2";
  fileId: string | null;
  onFileChange: (fileId: string | null) => void;
  /** Proportions de l'emplacement sur la plaquette, pour l'aperçu. */
  aspect: string;
  hint: string;
  children?: React.ReactNode;
}) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<"idle" | "uploading" | "error">("idle");
  const [error, setError] = useState("");
  const [lastFile, setLastFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);

  async function upload(file: File) {
    setLastFile(file);
    setStatus("uploading");
    setError("");
    try {
      const body = new FormData();
      body.set("slot", slot);
      body.set("file", await shrink(file), file.name);
      const res = await fetch(`/plaquettes/${brochureId}/visuel/import`, { method: "POST", body });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? "L’image n’a pas pu être enregistrée.");
      onFileChange(json.fileId);
      setStatus("idle");
    } catch (e) {
      setError(e instanceof Error && e.message !== "Failed to fetch" ? e.message : "La connexion a été interrompue pendant l’envoi.");
      setStatus("error");
    }
  }

  async function remove() {
    const res = await fetch(`/plaquettes/${brochureId}/visuel/import?slot=${slot}`, { method: "DELETE" });
    if (res.ok) onFileChange(null);
  }

  const picker = (
    <input
      ref={input}
      id={inputId}
      type="file"
      accept="image/*"
      className="visually-hidden"
      onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) upload(file);
      }}
    />
  );

  return (
    <div className={styles.slot}>
      {picker}
      {fileId ? (
        <div className={styles.chosen}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={fileUrl(fileId)} alt="Image retenue" className={styles.chosenImg} style={{ aspectRatio: aspect }} />
          <div className={styles.chosenSide}>
            <p className={styles.chosenLabel}>Image retenue</p>
            {children}
            <div className={styles.chosenActions}>
              <label htmlFor={inputId} className="btn btn--secondary btn--compact" role="button" tabIndex={0}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}>
                {status === "uploading" ? "Envoi…" : "Remplacer"}
              </label>
              <button type="button" className="btn btn--link" onClick={remove}>
                Retirer
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          className={`${styles.drop} ${dragging ? styles.dropActive : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) upload(file);
          }}
        >
          <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="var(--forest)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="1.5" />
            <circle cx="9" cy="10" r="1.6" />
            <path d="M21 16l-5-5-8 8" />
          </svg>
          <span className={styles.dropText}>{hint}</span>
          <label htmlFor={inputId} className="btn btn--secondary btn--compact" role="button" tabIndex={0}
            onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && input.current?.click()}>
            {status === "uploading" ? "Envoi en cours…" : "Choisir une image"}
          </label>
        </div>
      )}
      {status === "error" && (
        <div className={styles.slotError} role="alert">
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
