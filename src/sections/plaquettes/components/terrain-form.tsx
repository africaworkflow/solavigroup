"use client";

import { useRouter } from "next/navigation";
import { useCallback, useMemo, useState, useTransition } from "react";
import { floorCount, floorsLabel, formatAmount, formatHeight } from "../templates/owner/format";
import { defaultProgramLead, renderOwnerBrochure } from "../templates/owner/render";
import { POSITIONS, type OwnerBrochureData, type Position } from "../templates/owner/schema";
import { NumberField, Review, TextField } from "./fields";
import { LivePreview } from "./live-preview";
import { saveMessage, useAutosave } from "./use-autosave";
import pstyles from "./plaquettes.module.css";
import styles from "./terrain-form.module.css";

const TITLE_MAX = 45;

/**
 * Écran 5 : terrain et proposition. Chaque champ modifié met l'aperçu à jour ; la saisie est
 * enregistrée automatiquement, et « Enregistrer le brouillon » le fait tout de suite.
 */
export function TerrainForm({ brochureId, initialData }: { brochureId: string; initialData: OwnerBrochureData }) {
  const router = useRouter();
  const [data, setData] = useState(initialData);
  const [page, setPage] = useState(2);
  const [levelsOpen, setLevelsOpen] = useState(false);
  const [navigating, startNavigation] = useTransition();
  const { saveState, save } = useAutosave(brochureId, data, initialData);

  const update = useCallback(<K extends keyof OwnerBrochureData>(key: K, value: OwnerBrochureData[K]) => {
    setData((d) => ({ ...d, [key]: value }));
  }, []);

  const saveAndGo = (href: string) =>
    startNavigation(async () => {
      if (await save()) router.push(href);
    });

  const html = useMemo(() => renderOwnerBrochure(data), [data]);

  const titleLength = [...data.cover_title.replace(/\r?\n/g, "")].length;
  const amountText = formatAmount(data.amount_fcfa);
  const heightOk = !data.height.trim() || floorCount(data.height) !== null;
  const focus = (p: number) => () => setPage(p);

  return (
    <div className={styles.layout}>
      <form
        className={styles.form}
        onSubmit={(e) => {
          e.preventDefault();
          saveAndGo(`/plaquettes/${brochureId}/visuel`);
        }}
      >
        <a href="#apercu" className={styles.toPreview}>
          Voir l’aperçu
        </a>

        {/* ─── Le terrain ─── */}
        <fieldset className={styles.group}>
          <legend className={styles.legend}>Le terrain</legend>
          <TextField label="Adresse" value={data.address} onChange={(v) => update("address", v)} onFocus={focus(2)} />
          <div className={styles.row}>
            <TextField
              className={styles.grow2}
              label="Commune"
              value={data.district}
              onChange={(v) => update("district", v)}
              help="Pour la liste et la recherche ; n’apparaît pas sur la plaquette."
            />
            <TextField className={styles.grow1} label="Ville" value={data.city} onChange={(v) => update("city", v)} onFocus={focus(1)} />
          </div>
          <div className={styles.row}>
            <NumberField
              className={styles.grow1}
              label="Surface"
              unit="m²"
              grouped
              value={data.surface_m2}
              onChange={(v) => update("surface_m2", v)}
              onFocus={focus(2)}
            />
            <TextField
              className={styles.grow2}
              label="Référence foncière"
              value={data.land_title}
              onChange={(v) => update("land_title", v)}
              onFocus={focus(2)}
            />
            <TextField className={styles.grow1} label="Lot" value={data.lot} onChange={(v) => update("lot", v)} onFocus={focus(2)} />
          </div>
          <div className={styles.row}>
            <div className={`field ${styles.grow1}`}>
              <label htmlFor="position">Position</label>
              <select
                id="position"
                className="input"
                value={data.position}
                onChange={(e) => update("position", e.target.value as Position | "")}
                onFocus={focus(2)}
              >
                <option value="">Choisir…</option>
                {POSITIONS.map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </div>
            <TextField
              className={styles.grow1}
              label="Gabarit envisagé"
              value={data.height}
              onChange={(v) => update("height", v)}
              onFocus={focus(3)}
              placeholder="R+9"
              help={heightOk && data.height.trim() ? `Page 3 : « ${floorsLabel(data.height)} ».` : undefined}
              review={heightOk ? undefined : "Écrivez le gabarit sous la forme R+n (par exemple R+9) pour en déduire les étages."}
            />
          </div>
          <TextField
            label="Précision de position"
            value={data.position_detail}
            onChange={(v) => update("position_detail", v)}
            onFocus={focus(2)}
            help={`S’affiche sous « ${data.position || "la position"} », page 2.`}
          />
        </fieldset>

        {/* ─── La proposition ─── */}
        <fieldset className={`${styles.group} ${styles.groupRule}`}>
          <legend className={styles.legend}>La proposition</legend>
          <NumberField
            label="Montant proposé"
            unit="FCFA"
            grouped
            value={data.amount_fcfa}
            onChange={(v) => update("amount_fcfa", v)}
            onFocus={focus(2)}
            help={amountText ? `S’écrira « ${amountText} » sur la plaquette, pour ne jamais se couper.` : undefined}
          />
          <div className={styles.row}>
            <NumberField
              className={styles.grow1}
              label="Quote-part"
              unit="%"
              value={data.share_percent}
              onChange={(v) => update("share_percent", v)}
              onFocus={focus(2)}
            />
            <NumberField
              className={styles.grow1}
              label="Places de parking"
              value={data.parking_spaces}
              onChange={(v) => update("parking_spaces", v)}
              onFocus={focus(2)}
            />
          </div>
          <TextField
            label="Titre de couverture"
            multiline
            value={data.cover_title}
            onChange={(v) => update("cover_title", v)}
            onFocus={focus(1)}
            counter={
              <span className={styles.counter}>
                {titleLength} / {TITLE_MAX} caractères
              </span>
            }
            help="Deux lignes, coupées de façon équilibrée. Un retour à la ligne force la coupure."
            review={
              titleLength > TITLE_MAX
                ? "Au-delà de 45 caractères, le titre risque de passer sur trois lignes."
                : undefined
            }
          />
        </fieldset>

        {/* ─── Le programme ─── */}
        <details className={styles.program} open>
          <summary className={styles.summary}>
            <span className={styles.legend}>Le programme</span>
            <span className={styles.summaryNote}>Prérempli · page 3 de la plaquette</span>
          </summary>
          <div className={styles.programBody}>
            <TextField
              label="Chapô"
              multiline
              value={data.program_lead}
              onChange={(v) => update("program_lead", v)}
              onFocus={focus(3)}
              placeholder={defaultProgramLead(data)}
              help="Laissé vide, il suit le gabarit et la position."
            />

            <div className={styles.subgroup}>
              <span className="field__label">Typologies</span>
              {data.typologies.map((t, i) => (
                <div key={`${i}-${data.typologies.length}`} className={styles.typo}>
                  <input
                    aria-label={`Nom de la typologie ${i + 1}`}
                    className={`input ${styles.typoName}`}
                    value={t.name}
                    onFocus={focus(3)}
                    onChange={(e) => update("typologies", data.typologies.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                  />
                  <div className={`input ${styles.unitBox} ${styles.typoRange}`}>
                    <TypoNumber
                      label={`Surface minimale ${t.name || i + 1}`}
                      value={t.surface_min}
                      onFocus={focus(3)}
                      onChange={(v) => update("typologies", data.typologies.map((x, j) => (j === i ? { ...x, surface_min: v } : x)))}
                    />
                    <span className={styles.unit}>à</span>
                    <TypoNumber
                      label={`Surface maximale ${t.name || i + 1}`}
                      value={t.surface_max}
                      onFocus={focus(3)}
                      onChange={(v) => update("typologies", data.typologies.map((x, j) => (j === i ? { ...x, surface_max: v } : x)))}
                    />
                    <span className={styles.unit}>m²</span>
                  </div>
                  <input
                    aria-label={`Composition ${t.name || i + 1}`}
                    className={`input ${styles.typoCompo}`}
                    value={t.composition}
                    onFocus={focus(3)}
                    onChange={(e) =>
                      update("typologies", data.typologies.map((x, j) => (j === i ? { ...x, composition: e.target.value } : x)))
                    }
                  />
                  <button
                    type="button"
                    className={`btn btn--link ${styles.remove}`}
                    onClick={() => update("typologies", data.typologies.filter((_, j) => j !== i))}
                  >
                    Retirer<span className="visually-hidden"> la typologie {t.name}</span>
                  </button>
                </div>
              ))}
              {data.typologies.length > 4 && (
                <Review>Seules les 4 premières typologies figurent sur la plaquette.</Review>
              )}
              {data.typologies.length < 2 && <Review>La page 3 est prévue pour 2 à 4 typologies.</Review>}
              <button
                type="button"
                className="btn btn--link"
                style={{ alignSelf: "flex-start" }}
                onClick={() =>
                  update("typologies", [...data.typologies, { name: "", surface_min: null, surface_max: null, composition: "" }])
                }
              >
                Ajouter une typologie
              </button>
            </div>

            <div className={styles.levelsBox}>
              <span>
                <span style={{ fontWeight: 500 }}>Niveaux et équipements</span>
                <span className={styles.levelsSummary}>
                  {data.levels.length} lignes :{" "}
                  {data.levels.map((l) => (l.floors ? floorsLabel(data.height).toLowerCase() : l.name.toLowerCase())).join(", ")}
                </span>
              </span>
              <button type="button" className="btn btn--link" aria-expanded={levelsOpen} onClick={() => setLevelsOpen((o) => !o)}>
                {levelsOpen ? "Fermer" : "Modifier les textes"}
              </button>
            </div>
            {levelsOpen && (
              <div className={styles.subgroup}>
                {data.levels.map((l, i) => (
                  <div key={i} className={styles.level}>
                    {l.floors ? (
                      <div className="field">
                        <span className="field__label">Niveau</span>
                        <p className={styles.computed}>{floorsLabel(data.height)}</p>
                        <p className="field__help">Déduit du gabarit {formatHeight(data.height) || "envisagé"}.</p>
                      </div>
                    ) : (
                      <TextField
                        label="Niveau"
                        value={l.name}
                        onFocus={focus(3)}
                        onChange={(v) => update("levels", data.levels.map((x, j) => (j === i ? { ...x, name: v } : x)))}
                      />
                    )}
                    <TextField
                      label="Description"
                      multiline
                      value={l.description}
                      onFocus={focus(3)}
                      onChange={(v) => update("levels", data.levels.map((x, j) => (j === i ? { ...x, description: v } : x)))}
                    />
                  </div>
                ))}
                {data.levels.length > 6 && <Review>Seules les 6 premières lignes figurent sur la plaquette.</Review>}
              </div>
            )}
          </div>
        </details>

        {/* ─── Bas de page ─── */}
        <div className={pstyles.stepFooter}>
          <button type="button" className={pstyles.backLink} onClick={() => saveAndGo(`/plaquettes/${brochureId}/gabarit`)}>
            Retour
          </button>
          <span className={pstyles.spacer} />
          <span className={pstyles.savedNote} role="status" aria-live="polite">
            {saveMessage(saveState)}
          </span>
          <button type="button" className="btn btn--secondary" onClick={() => save()}>
            Enregistrer le brouillon
          </button>
          <button type="submit" className="btn btn--primary">
            {navigating ? "Enregistrement…" : "Continuer vers le visuel"}
          </button>
        </div>
        {saveState.status === "error" && (
          <p className="notice" role="alert">
            {saveState.error}
          </p>
        )}
      </form>

      <aside id="apercu" aria-label="Aperçu de la plaquette" className={styles.preview}>
        <LivePreview html={html} page={page} onPageChange={setPage} />
        <p className={styles.previewNote}>
          L’aperçu se met à jour à chaque champ modifié. Le visuel se choisit à l’étape suivante.
        </p>
      </aside>
    </div>
  );
}

/** Petit champ numérique sans cadre, à l'intérieur d'une boîte « 50 à 65 m² ». */
function TypoNumber({
  label,
  value,
  onChange,
  onFocus,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  onFocus: () => void;
}) {
  const [text, setText] = useState(value === null ? "" : String(value));
  return (
    <input
      aria-label={label}
      inputMode="numeric"
      className={styles.typoNumber}
      value={text}
      onFocus={onFocus}
      onChange={(e) => {
        setText(e.target.value);
        const n = Number(e.target.value.replace(/\s/g, "").replace(",", "."));
        onChange(e.target.value.trim() && Number.isFinite(n) ? n : null);
      }}
    />
  );
}
