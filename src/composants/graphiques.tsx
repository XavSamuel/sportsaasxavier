import type { Ton, TonNeutre } from "@/domaines/entrainements/sports";
import type { Macros } from "@/domaines/nutrition/macros";
import { heuresMinutes, nombre, pourcentage } from "@/lib/formats";
import { placerPoints } from "@/lib/geometrie";

/** Profil de dénivelé rempli de rayures diagonales, à la couleur du sport. */
export function ProfilDenivele({
  altitudes,
  distanceM,
  ton,
}: {
  altitudes: number[];
  distanceM: number;
  ton: Ton;
}) {
  if (altitudes.length < 2) return null; // un profil a besoin d'au moins deux points
  const points = placerPoints(
    altitudes,
    { gauche: 0, droite: 340, haut: 12, bas: 124 },
    { min: 0 },
  )
    .map((p) => p.join(","))
    .join(" L");
  const km = distanceM / 1000;
  return (
    <figure className="graphique">
      <svg role="img" aria-label="Profil de dénivelé" viewBox="0 0 340 130">
        <defs>
          <pattern id="rayures-profil" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="12" height="12" fill="var(--papier)" />
            <rect width="6" height="12" fill={`var(--${ton})`} />
          </pattern>
        </defs>
        <path d={`M${points} L340,130 L0,130 Z`} fill="url(#rayures-profil)" />
        <path d={`M${points}`} fill="none" stroke="var(--marine)" strokeWidth="3" strokeLinejoin="round" />
        <path d="M0 129 H340" stroke="var(--marine)" strokeWidth="2" />
      </svg>
      <figcaption className="graphique-axe">
        <span>0 km</span>
        <span>{nombre(km / 2, 1)} km</span>
        <span>{nombre(km, 1)} km</span>
      </figcaption>
    </figure>
  );
}

/** Fréquence cardiaque du début à la fin de la séance. */
export function CourbeFc({ valeurs, dureeS }: { valeurs: number[]; dureeS: number }) {
  if (valeurs.length < 2) return null;
  const min = Math.min(...valeurs);
  const max = Math.max(...valeurs);
  const points = placerPoints(valeurs, { gauche: 0, droite: 340, haut: 8, bas: 88 })
    .map((p) => p.join(","))
    .join(" L");
  return (
    <figure className="graphique">
      <svg role="img" aria-label={`Fréquence cardiaque, de ${min} à ${max} bpm`} viewBox="0 0 340 104">
        <path d={`M${points} L340,104 L0,104 Z`} fill="var(--repere)" />
        <path d={`M${points}`} fill="none" stroke="var(--marine)" strokeWidth="3" strokeLinejoin="round" />
        <path d="M0 103 H340" stroke="var(--marine)" strokeWidth="2" />
      </svg>
      <figcaption className="graphique-axe">
        <span>0:00</span>
        <span>{min} à {max} bpm</span>
        <span>{heuresMinutes(dureeS)}</span>
      </figcaption>
    </figure>
  );
}

/** Petite courbe de tendance avec le dernier point marqué. */
export function Tendance({
  valeurs,
  description,
}: {
  valeurs: number[];
  description: string;
}) {
  if (valeurs.length === 0) return null;
  const xy = placerPoints(valeurs, { gauche: 8, droite: 292, haut: 8, bas: 52 });
  const points = xy.map((p) => p.join(",")).join(" ");
  const [x, y] = xy[xy.length - 1];
  const trait = { fill: "none", strokeLinejoin: "round", strokeLinecap: "round" } as const;
  return (
    <svg className="tendance" role="img" aria-label={description} viewBox="0 0 300 60">
      <polyline points={points} stroke="var(--marine)" strokeWidth="4" {...trait} />
      <circle cx={x} cy={y} r="6" fill="var(--papier)" stroke="var(--marine)" strokeWidth="3.5" />
    </svg>
  );
}

const ANNEAUX = [
  { cle: "proteinesG", nom: "protéines", rayon: 78, couleur: "var(--valeur)" },
  { cle: "glucidesG", nom: "glucides", rayon: 62, couleur: "var(--milieu)" },
  { cle: "lipidesG", nom: "lipides", rayon: 46, couleur: "var(--repere)" },
] as const;

export function AnneauxMacros({ mange, cible }: { mange: Macros; cible: Macros }) {
  const parts = ANNEAUX.map((a) => ({ ...a, part: pourcentage(mange[a.cle], cible[a.cle]) }));
  return (
    <svg
      className="anneaux"
      role="img"
      aria-label={`Macros du jour : ${parts.map((p) => `${p.nom} ${p.part} %`).join(", ")}`}
      viewBox="0 0 180 180"
    >
      {parts.map(({ cle, rayon, couleur, part }) => (
        <g key={cle} fill="none">
          <circle
            className="anneau" cx="90" cy="90" r={rayon} stroke={couleur} strokeWidth="14"
            pathLength="100" strokeDasharray={`${part} 100`} transform="rotate(-90 90 90)"
          />
          <circle cx="90" cy="90" r={rayon + 7} stroke="var(--marine)" strokeWidth="2" />
          <circle cx="90" cy="90" r={rayon - 7} stroke="var(--marine)" strokeWidth="2" />
        </g>
      ))}
    </svg>
  );
}

export type Colonne = {
  cle: string;
  etiquette?: string;
  /** Part de la hauteur, de 0 à 1. */
  hauteur: number;
  ton: Ton | TonNeutre;
  /** Prévu mais pas (encore) fait : contour pointillé. */
  fantome?: boolean;
  active?: boolean;
};

export function Colonnes({
  colonnes,
  description,
  serrees = false,
}: {
  colonnes: Colonne[];
  description: string;
  serrees?: boolean;
}) {
  return (
    <div role="img" aria-label={description} className={serrees ? "colonnes colonnes--serrees" : "colonnes"}>
      {colonnes.map((c) => (
        <div key={c.cle} className="colonne">
          <div className="colonne-piste">
            <div
              className={c.fantome ? "colonne-barre colonne-barre--fantome" : `colonne-barre fond-${c.ton}`}
              style={{ height: `${Math.max(5, c.hauteur * 100)}%` }}
            />
          </div>
          {c.etiquette ? (
            <span className={c.active ? "colonne-nom colonne-nom--active" : "colonne-nom"}>
              {c.etiquette}
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}
