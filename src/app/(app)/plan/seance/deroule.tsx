import { MOMENTS } from "@/composants/moments";
import { etapes } from "@/domaines/entrainements/intervalles";
import { resumerSeries } from "@/domaines/entrainements/muscu";
import type { SeancePrete } from "@/domaines/plans/programme";
import { minutesSecondes } from "@/lib/formats";

export const estVide = ({ programme }: SeancePrete) => programme.genre === "muscu" && programme.exercices.length === 0;

/** Les exercices, ou les étapes d'intervalles, ligne par ligne. */
export function Deroule({ programme }: { programme: SeancePrete["programme"] }) {
  if (programme.genre === "muscu") {
    return programme.exercices.map((e, i) => (
      <div key={i} className="ligne">
        <strong className="ligne-textes">{e.nom}</strong>
        <span>{resumerSeries(e)}</span>
      </div>
    ));
  }
  const { fois, recupS } = programme.reglages;
  // Les répétitions tiennent en une ligne d'effort et une de récup.
  return etapes({ ...programme.reglages, fois: Math.min(2, fois) })
    .filter((e) => !e.rang.startsWith("2 /"))
    .map((e, i) => (
      <div key={i} className="ligne">
        <span aria-hidden="true" className={`puce moment--${MOMENTS[e.genre]}`} />
        <strong className="ligne-textes">{e.nom}</strong>
        <span>
          {e.genre === "effort" ? `${fois} × ` : e.genre === "recup" && recupS > 0 ? `${fois - 1} × ` : ""}
          {e.dureeS ? minutesSecondes(e.dureeS) : "sans minuterie"}
        </span>
      </div>
    ));
}
