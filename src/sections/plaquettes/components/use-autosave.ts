"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { saveBrochureData } from "../server/actions";
import type { OwnerBrochureData } from "../templates/owner/schema";

const AUTOSAVE_MS = 1500;
const timeFormat = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Dakar" });

export type SaveState = { status: "idle" | "saving" | "saved" | "error"; at?: string; error?: string };

/**
 * Enregistrement des données d'une plaquette : automatique peu après chaque modification,
 * immédiat avec `save()` (« Enregistrer le brouillon », changement d'étape).
 */
export function useAutosave(brochureId: string, data: OwnerBrochureData, initialData: OwnerBrochureData) {
  const [saveState, setSaveState] = useState<SaveState>({ status: "idle" });
  const dirty = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dataRef = useRef(data);

  const save = useCallback(async () => {
    if (timer.current) clearTimeout(timer.current);
    dirty.current = false;
    setSaveState({ status: "saving" });
    const result = await saveBrochureData(brochureId, dataRef.current);
    if (result.ok) setSaveState({ status: "saved", at: timeFormat.format(new Date(result.savedAt)) });
    else {
      dirty.current = true;
      setSaveState({ status: "error", error: result.error });
    }
    return result.ok;
  }, [brochureId]);

  useEffect(() => {
    dataRef.current = data;
    if (data === initialData) return;
    dirty.current = true;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(save, AUTOSAVE_MS);
  }, [data, initialData, save]);

  // Prévenir avant de quitter la page avec une saisie non enregistrée.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  return { saveState, save };
}

/** Message d'état sous les boutons : « Brouillon enregistré à 14:32. » */
export function saveMessage(s: SaveState) {
  if (s.status === "saving") return "Enregistrement…";
  if (s.status === "saved") return `Brouillon enregistré à ${s.at}.`;
  return "";
}
