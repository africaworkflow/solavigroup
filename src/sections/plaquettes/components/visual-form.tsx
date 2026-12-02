"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState, useTransition } from "react";
import { renderOwnerBrochure } from "../templates/owner/render";
import { ILLUSTRATION_MENTION, type OwnerBrochureData } from "../templates/owner/schema";
import { brochureVisuals, type Page2Kind } from "../visuals";
import { PlanPanel } from "../plan/plan-panel";
import type { PlanData } from "../plan/types";
import { TextField } from "./fields";
import { ImageSlot } from "./image-slot";
import { LivePreview } from "./live-preview";
import pstyles from "./plaquettes.module.css";
import styles from "./visual-form.module.css";
import { saveMessage, useAutosave } from "./use-autosave";

type Choice = { title: string; text: string; available: boolean };

/** Carte de choix (composant Stepper). Une option à venir est un bloc en pointillés, pas une carte désactivée. */
function Choices({
  name,
  legend,
  options,
  selected,
  onSelect,
}: {
  name: string;
  legend: string;
  options: Choice[];
  selected: number;
  onSelect?: (index: number) => void;
}) {
  return (
    <fieldset className={styles.choices}>
      <legend className={styles.choicesLegend}>{legend}</legend>
      <div className={styles.choiceRow}>
        {options.map((o, i) =>
          o.available ? (
            <label key={o.title} className={`${styles.choice} ${i === selected ? styles.choiceOn : ""}`}>
              <input
                type="radio"
                name={name}
                checked={i === selected}
                onChange={() => onSelect?.(i)}
                className={styles.radio}
              />
              <span>
                <span className={styles.choiceTitle}>{o.title}</span>
                <span className={styles.choiceText}>{o.text}</span>
              </span>
            </label>
          ) : (
            <div key={o.title} className={styles.choiceSoon}>
              <span className={styles.choiceTitle} style={{ color: "var(--ink-muted)" }}>
                {o.title}
              </span>
              <span className={styles.choiceText}>{o.text}</span>
              <span className="pill pill--soon" style={{ alignSelf: "flex-start" }}>
                En préparation
              </span>
            </div>
          ),
        )}
      </div>
    </fieldset>
  );
}

/** Légende libre d'une image importée, avec la mention d'ambiance à portée de main. */
function CaptionField({ value, onChange, onFocus }: { value: string; onChange: (v: string) => void; onFocus: () => void }) {
  return (
    <>
      <TextField
        label="Légende sous l’image"
        multiline
        value={value}
        onChange={onChange}
        onFocus={onFocus}
        help="Libre pour une image importée."
      />
      {value.trim() !== ILLUSTRATION_MENTION && (
        <button type="button" className="btn btn--link" style={{ alignSelf: "flex-start", fontSize: 14, whiteSpace: "normal", textAlign: "left" }} onClick={() => onChange(ILLUSTRATION_MENTION)}>
          Reprendre la mention « Illustration d’ambiance »
        </button>
      )}
    </>
  );
}

/** Écran 6 : visuel. Lot 4 : les deux emplacements se remplissent par import. */
export function VisualForm({
  brochureId,
  initialData,
  initialCover,
  initialPage2,
  initialPage2Kind,
  initialPlan,
}: {
  brochureId: string;
  initialData: OwnerBrochureData;
  initialCover: string | null;
  initialPage2: string | null;
  initialPage2Kind: Page2Kind | null;
  /** Dernier plan cadastral lu pour cette plaquette. */
  initialPlan: PlanData | null;
}) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [cover, setCover] = useState(initialCover);
  const [page2, setPage2] = useState(initialPage2);
  const [page2Kind, setPage2Kind] = useState(initialPage2Kind);
  const [page, setPage] = useState(1);
  /** Contenu du bandeau de la page 2 : plan de situation ou image importée. */
  const [page2Mode, setPage2Mode] = useState<"plan" | "import">(initialPage2Kind === "plan" ? "plan" : "import");
  const onPlanApplied = useCallback((fileId: string) => {
    setPage2(fileId);
    setPage2Kind("plan");
    setPage(2);
  }, []);
  const onFillFields = useCallback((values: Partial<OwnerBrochureData>) => setData((d) => ({ ...d, ...values })), []);
  const [navigating, startNavigation] = useTransition();
  const { saveState, save } = useAutosave(brochureId, data, initialData);

  const html = useMemo(
    () =>
      renderOwnerBrochure(data, {
        visuals: brochureVisuals({ coverFileId: cover, page2FileId: page2, page2Kind, data }),
      }),
    [data, cover, page2, page2Kind],
  );

  const saveAndGo = (href: string) =>
    startNavigation(async () => {
      if (await save()) router.push(href);
    });

  return (
    <>
      <div className={styles.layout}>
        <div className={styles.main}>
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNumber}>1</span>Couverture
            </h2>
            <Choices
              name="cover-source"
              legend="Origine de l’image"
              selected={1}
              options={[
                { title: "Générer une illustration", text: "À partir d’une photo du site, si vous en avez une.", available: false },
                { title: "Importer une image", text: "Rendu d’architecte ou photo du site.", available: true },
              ]}
            />
            <ImageSlot
              brochureId={brochureId}
              slot="cover"
              fileId={cover}
              aspect="794 / 800"
              hint="Rendu d’architecte ou photo du site, de préférence en hauteur. L’image entière occupe le haut de la couverture."
              onFileChange={(id) => {
                setCover(id);
                setPage(1);
              }}
            >
              <CaptionField value={data.cover_caption} onChange={(v) => setData((d) => ({ ...d, cover_caption: v }))} onFocus={() => setPage(1)} />
            </ImageSlot>
          </section>

          <section className={`${styles.section} ${styles.sectionRule}`}>
            <h2 className={styles.sectionTitle}>
              <span className={styles.sectionNumber}>2</span>Page 2
            </h2>
            <Choices
              name="page2-source"
              legend="Contenu du bandeau"
              selected={page2Mode === "plan" ? 0 : 2}
              onSelect={(i) => setPage2Mode(i === 0 ? "plan" : "import")}
              options={[
                { title: "Plan de situation", text: "Lu sur le plan cadastral.", available: true },
                { title: "Illustration", text: "Même immeuble, autre vue.", available: false },
                { title: "Image importée", text: "Rendu ou photo.", available: true },
              ]}
            />
            {page2Mode === "plan" ? (
              <PlanPanel
                brochureId={brochureId}
                initialPlan={initialPlan}
                data={data}
                onPlanApplied={onPlanApplied}
                onFillFields={onFillFields}
              />
            ) : (
            <ImageSlot
              brochureId={brochureId}
              slot="page2"
              fileId={page2Kind === "plan" ? null : page2}
              aspect="794 / 290"
              hint="Un bandeau très large (794 × 290) : une vue de l’entrée ou un détail se recadre mieux qu’une façade entière."
              onFileChange={(id) => {
                setPage2(id);
                setPage2Kind(id ? "import" : null);
                setPage(2);
              }}
            >
              <CaptionField value={data.page2_caption} onChange={(v) => setData((d) => ({ ...d, page2_caption: v }))} onFocus={() => setPage(2)} />
            </ImageSlot>
            )}
          </section>

          <p className={styles.note}>
            La mention « Illustration d’ambiance » est ajoutée automatiquement sous chaque visuel généré.
          </p>
        </div>

        <aside aria-label="Aperçu de la plaquette" className={styles.preview}>
          <LivePreview html={html} page={page} onPageChange={setPage} />
        </aside>
      </div>

      <div className={pstyles.stepFooter} style={{ marginTop: 36 }}>
        <button type="button" className={pstyles.backLink} onClick={() => saveAndGo(`/plaquettes/${brochureId}/terrain`)}>
          Retour
        </button>
        <span className={pstyles.spacer} />
        <span className={pstyles.savedNote} role="status" aria-live="polite">
          {saveMessage(saveState)}
        </span>
        <button type="button" className="btn btn--secondary" onClick={() => save()}>
          Enregistrer le brouillon
        </button>
        <button type="button" className="btn btn--primary" onClick={() => saveAndGo(`/plaquettes/${brochureId}/apercu`)}>
          {navigating ? "Enregistrement…" : "Continuer vers l’aperçu"}
        </button>
      </div>
      {saveState.status === "error" && (
        <p className="notice" role="alert" style={{ marginTop: 12 }}>
          {saveState.error}
        </p>
      )}
    </>
  );
}
