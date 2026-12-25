"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Etapes, Legende } from "@/composants/base";
import { Colonnes } from "@/composants/graphiques";
import { TONS_SPORT } from "@/domaines/entrainements/sports";
import { TONS_PHASE, type PlanPropose as Plan } from "@/domaines/plans/exemples";
import { NOMS_OBJECTIF, type Objectif } from "@/domaines/plans/objectif";
import { JOURS, ajouterJours, dateCourte, lundiDe } from "@/lib/dates";
import { nombre } from "@/lib/formats";
import { modifierParcours } from "../../parcours";
import { AvecBrouillon } from "../avec-brouillon";

export function PlanPropose({ aujourdhui, plan }: { aujourdhui: string; plan: Plan }) {
  const router = useRouter();
  const debut = ajouterJours(lundiDe(aujourdhui), 7);

  function accepter(objectif: Objectif) {
    modifierParcours({ accepte: { objectif, debut: aujourdhui }, brouillon: null });
    router.push("/plan");
  }

  return (
    <AvecBrouillon>
      {(_, objectif) => (
        <div className="ecran-corps ecran-corps--etroit">
          <Etapes etape={3} />
          <section className="carte">
            <div className="rangee">
              <span className="etiquette">{resumer(objectif)}</span>
              {objectif.date ? (
                <span className="etiquette insecable">{dateCourte(objectif.date)}</span>
              ) : null}
            </div>
            <h2 className="question">
              Volume par semaine
            </h2>
            <Colonnes
              serrees
              description="Exemple de volume sur 20 semaines : il monte par blocs, baisse toutes les 4 semaines, puis diminue avant la course."
              colonnes={plan.volumes.map((v, i) => ({
                cle: String(i),
                hauteur: v.hauteur,
                ton: TONS_PHASE[v.phase].ton,
              }))}
            />
            <Legende entrees={Object.values(TONS_PHASE)} />
            <p className="discret">
              Exemple fixe : il ne suit pas encore tes réponses. Elles compteront quand la création
              de plans sera branchée.
            </p>
          </section>

          <section className="carte carte--pleine">
            <div className="ligne">
              <h2 className="etiquette">Première semaine · {dateCourte(debut)}</h2>
            </div>
            <ul>
              {plan.premiereSemaine.map((s) => (
                <li key={s.rang} className="ligne ligne--separee" style={{ justifyContent: "flex-start" }}>
                  <strong style={{ width: 34, fontSize: 13 }}>{JOURS[s.rang].court}</strong>
                  <span aria-hidden="true" className={`puce fond-${TONS_SPORT[s.sport]}`} />
                  <span>{s.titre}</span>
                </li>
              ))}
            </ul>
          </section>

          <div className="actions">
            <button type="button" className="bouton" onClick={() => accepter(objectif)}>
              Accepter le plan
            </button>
            <Link href="/plan/objectif/ajuster" className="bouton bouton--second">
              Ajuster
            </Link>
          </div>
        </div>
      )}
    </AvecBrouillon>
  );
}

function resumer({ type, distanceKm, deniveleM }: Objectif): string {
  const details = [
    distanceKm ? `${nombre(distanceKm, 1)} km` : null,
    deniveleM ? `${nombre(deniveleM)}\u00a0m\u00a0D+` : null,
  ].filter(Boolean);
  return [NOMS_OBJECTIF[type], ...details].join(" · ");
}
