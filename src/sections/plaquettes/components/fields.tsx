"use client";

import { useId, useState } from "react";
import { groupDigits } from "../templates/owner/format";
import styles from "./terrain-form.module.css";

/** Lit un nombre saisi : espaces et espaces insécables ignorés, virgule décimale acceptée. */
export function parseNumber(text: string): { value: number | null; invalid: boolean } {
  const cleaned = text.replace(/[\s  ]/g, "").replace(",", ".");
  if (!cleaned) return { value: null, invalid: false };
  const n = Number(cleaned);
  return Number.isFinite(n) ? { value: n, invalid: false } : { value: null, invalid: true };
}

/** Message « À revoir » d'un champ (composant Field) : pastille terracotta, la saisie reste acceptée. */
export function Review({ id, children }: { id?: string; children: React.ReactNode }) {
  return (
    <p id={id} className={`notice ${styles.review}`}>
      <span>
        <strong style={{ fontWeight: 500 }}>À revoir.</strong> {children}
      </span>
    </p>
  );
}

type BaseProps = {
  label: string;
  help?: React.ReactNode;
  review?: React.ReactNode;
  counter?: React.ReactNode;
  onFocus?: () => void;
  className?: string;
  /** Identifiant stable du champ, pour y mener depuis l'étape 4 (« Compléter les données »). */
  fieldId?: string;
};

export function TextField({
  label,
  value,
  onChange,
  help,
  review,
  counter,
  onFocus,
  className,
  placeholder,
  multiline,
  fieldId,
}: BaseProps & {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  multiline?: boolean;
}) {
  const autoId = useId();
  const id = fieldId ?? autoId;
  const describedBy = [help ? `${id}-help` : "", review ? `${id}-review` : ""].filter(Boolean).join(" ") || undefined;
  return (
    <div className={`field ${className ?? ""}`}>
      <div className={styles.labelRow}>
        <label htmlFor={id}>{label}</label>
        {counter}
      </div>
      {multiline ? (
        <textarea
          id={id}
          className={`input ${styles.textarea}`}
          value={value}
          placeholder={placeholder}
          rows={2}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          aria-describedby={describedBy}
        />
      ) : (
        <input
          id={id}
          type="text"
          className="input"
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onFocus={onFocus}
          aria-describedby={describedBy}
        />
      )}
      {help && (
        <p id={`${id}-help`} className="field__help">
          {help}
        </p>
      )}
      {review && <Review id={`${id}-review`}>{review}</Review>}
    </div>
  );
}

/**
 * Champ numérique avec unité dans la boîte (composant Field). Garde le texte saisi tel quel ;
 * un texte illisible est signalé, jamais refusé.
 */
export function NumberField({
  label,
  value,
  onChange,
  unit,
  help,
  review,
  onFocus,
  className,
  grouped,
  ariaLabel,
  fieldId,
}: BaseProps & {
  value: number | null;
  onChange: (v: number | null) => void;
  unit?: string;
  grouped?: boolean;
  ariaLabel?: string;
}) {
  const autoId = useId();
  const id = fieldId ?? autoId;
  const format = (n: number | null) => (n === null ? "" : grouped ? groupDigits(n) : String(n).replace(".", ","));
  const [text, setText] = useState(() => format(value));
  const { invalid } = parseNumber(text);
  const describedBy = [help ? `${id}-help` : "", invalid || review ? `${id}-review` : ""].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`field ${className ?? ""}`}>
      {label && <label htmlFor={id}>{label}</label>}
      <div className={`input ${styles.unitBox}`}>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          aria-label={ariaLabel}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            onChange(parseNumber(e.target.value).value);
          }}
          onBlur={() => {
            const parsed = parseNumber(text);
            if (!parsed.invalid) setText(format(parsed.value));
          }}
          onFocus={onFocus}
          aria-describedby={describedBy}
        />
        {unit && <span className={styles.unit}>{unit}</span>}
      </div>
      {help && (
        <p id={`${id}-help`} className="field__help">
          {help}
        </p>
      )}
      {invalid ? (
        <Review id={`${id}-review`}>Saisissez un nombre en chiffres ; ce texte ne peut pas figurer sur la plaquette.</Review>
      ) : (
        review && <Review id={`${id}-review`}>{review}</Review>
      )}
    </div>
  );
}
