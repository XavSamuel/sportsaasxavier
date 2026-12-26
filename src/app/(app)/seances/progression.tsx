import type { ReactNode } from "react";
import type { Progression } from "@/domaines/entrainements/muscu";
import { dateCourte } from "@/lib/dates";
import { ecart, nombre } from "@/lib/formats";

/** Meilleure série d'un exercice, l'écart avec la fois d'avant, et les dernières fois en barres. */
export function LigneProgression({ progression, children }: { progression: Progression; children?: ReactNode }) {
  const { nom, unite, points } = progression;
  const dernier = points[points.length - 1];
  const avant = points[points.length - 2];
  const max = Math.max(...points.map((p) => p.valeur), 1);
  const difference = avant ? dernier.valeur - avant.valeur : 0;
  return (
    <div className="ligne">
      <div className="ligne-textes">
        <strong>{nom}</strong>
        {children ? <p className="discret">{children}</p> : null}
      </div>
      {points.length > 1 ? (
        <div
          className="mini-colonnes"
          role="img"
          aria-label={points.map((p) => `${dateCourte(p.date)} : ${nombre(p.valeur, 2)} ${unite}`).join(", ")}
        >
          {points.map((p, i) => (
            <span
              key={i}
              className={i === points.length - 1 ? "fond-valeur" : "fond-repere"}
              style={{ height: `${Math.max(8, (p.valeur / max) * 100)}%` }}
            />
          ))}
        </div>
      ) : null}
      <div className="progression-chiffre">
        <span className="chiffre chiffre--s">
          {nombre(dernier.valeur, 2)}
          <small> {unite}</small>
        </span>
        <span className="discret">
          {avant ? (difference === 0 ? "Pareil" : `${ecart(difference)} ${unite}`) : "1re fois"}
        </span>
      </div>
    </div>
  );
}
