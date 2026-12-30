"use client";

import { Segments } from "@/composants/controles";
import { IconeMoins, IconePlus } from "@/composants/icones";
import type { Moment } from "@/composants/moments";
import { INTERVALLES_DEPART, type ReglagesIntervalles } from "@/domaines/entrainements/intervalles";
import { dureeProgramme } from "@/domaines/plans/programme";
import { heuresMinutes, minutesSecondes } from "@/lib/formats";

/** Bâtit des intervalles : échauffement, répétitions, effort, récup, retour au calme. */
export function BatirIntervalles({
  reglages: r,
  onChange,
}: {
  reglages: ReglagesIntervalles;
  onChange: (reglages: ReglagesIntervalles) => void;
}) {
  const total = dureeProgramme({ genre: "intervalles", reglages: r });
  const reglage = (cle: "echauffementS" | "effortS" | "recupS" | "retourS", nom: string, moment: Moment, min: number, max: number) => (
    <Pas
      nom={nom}
      moment={moment}
      valeur={r[cle] > 0 ? minutesSecondes(r[cle]) : "Aucun"}
      onChange={(sens) => {
        // Pas de 15 s pour les courtes durées, d'une minute pour les longues.
        const pas = r[cle] + Math.min(0, sens) < 180 ? 15 : 60;
        onChange({ ...r, [cle]: Math.min(max, Math.max(min, r[cle] + sens * pas)) });
      }}
    />
  );
  return (
    <section className="pile pile--large" aria-label="Intervalles">
      <Segments
        legende="Je mesure l’effort"
        options={[{ valeur: "temps", nom: "Au temps" }, { valeur: "distance", nom: "En distance" }]}
        valeur={r.effortS > 0 ? "temps" : "distance"}
        onChange={(v) =>
          onChange(
            v === "temps"
              ? { ...r, effortS: r.effortS || INTERVALLES_DEPART.effortS, effortDistance: "" }
              : { ...r, effortS: 0, effortDistance: r.effortDistance || "400 m" },
          )
        }
      />
      <div className="carte carte--pleine">
        {reglage("echauffementS", "Échauffement", "echauffement", 0, 3600)}
        <Pas nom="Répétitions" valeur={`${r.fois} ×`} onChange={(sens) => onChange({ ...r, fois: Math.min(40, Math.max(1, r.fois + sens)) })} />
        {r.effortS > 0 ? (
          reglage("effortS", "Effort", "effort", 15, 3600)
        ) : (
          <label className="ligne">
            <span aria-hidden="true" className="puce moment--effort" />
            <span className="question ligne-textes">Effort</span>
            <input
              className="saisie batir-distance"
              maxLength={20}
              autoComplete="off"
              aria-invalid={!r.effortDistance.trim()}
              value={r.effortDistance}
              onChange={(e) => onChange({ ...r, effortDistance: e.target.value })}
            />
          </label>
        )}
        {reglage("recupS", "Récup", "recup", 0, 1800)}
        {reglage("retourS", "Retour au calme", "fin", 0, 3600)}
        {total > 0 ? (
          <div className="ligne">
            <span className="question ligne-textes">Total</span>
            <span className="chiffre chiffre--s">{heuresMinutes(total)}</span>
          </div>
        ) : null}
      </div>
    </section>
  );
}

function Pas({ nom, moment, valeur, onChange }: { nom: string; moment?: Moment; valeur: string; onChange: (sens: 1 | -1) => void }) {
  return (
    <div className="ligne">
      {moment ? <span aria-hidden="true" className={`puce moment--${moment}`} /> : null}
      <span className="question ligne-textes">{nom}</span>
      <button type="button" className="bouton-carre" aria-label={`${nom} : moins`} onClick={() => onChange(-1)}><IconeMoins /></button>
      <output className="chiffre chiffre--s pas-valeur" aria-label={nom}>{valeur}</output>
      <button type="button" className="bouton-carre" aria-label={`${nom} : plus`} onClick={() => onChange(1)}><IconePlus /></button>
    </div>
  );
}
