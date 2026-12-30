"use client";

import Link from "next/link";
import { useMemo, useState, useTransition, type ReactNode } from "react";
import { Chiffre, Etapes, Legende } from "@/composants/base";
import { Colonnes } from "@/composants/graphiques";
import { IconeAlerte, IconeDroite, IconeGauche } from "@/composants/icones";
import { TONS_SPORT, type TonNeutre } from "@/domaines/entrainements/sports";
import { preparerDemande, type Contexte } from "@/domaines/plans/demande";
import { genererPlan, longueVisee, monteeVisee, resumerPlan, type Phase, type Plan } from "@/domaines/plans/generer";
import { NOMS_OBJECTIF, type Objectif } from "@/domaines/plans/objectif";
import { resumer } from "@/domaines/plans/prevue";
import type { Reglages } from "@/domaines/plans/reglages";
import { JOURS, ajouterJours, dateCourte, rangDuJour } from "@/lib/dates";
import { heuresMinutes, nombre } from "@/lib/formats";
import { SANS_RESEAU, siPanne } from "@/lib/reseau";
import { modifierParcours, type Brouillon } from "../../parcours";
import { accepterPlan } from "../actions";
import { AvecBrouillon } from "../avec-brouillon";

/** De plus en plus foncé à l’approche de la course. */
const TONS_PHASE: Record<Phase, { nom: string; ton: TonNeutre }> = {
  base: { nom: "Base", ton: "repere" },
  developpement: { nom: "Développement", ton: "milieu" },
  affutage: { nom: "Affûtage", ton: "valeur" },
};

export function PlanPropose({ contexte }: { contexte: Contexte }) {
  return (
    <AvecBrouillon>
      {({ reglages }, brouillon) => (
        <Proposition contexte={contexte} reglages={reglages} brouillon={brouillon} />
      )}
    </AvecBrouillon>
  );
}

function Proposition({
  contexte,
  reglages,
  brouillon,
}: {
  contexte: Contexte;
  reglages: Reglages;
  brouillon: Brouillon;
}) {
  const { objectif, origine } = brouillon;
  const [enCours, lancer] = useTransition();
  const [erreur, setErreur] = useState<string | null>(null);
  const plan = useMemo(
    () => genererPlan(preparerDemande(contexte, objectif, reglages, origine)),
    [contexte, objectif, reglages, origine],
  );
  const r = resumerPlan(plan);
  const visee = longueVisee(objectif);
  // Sous 60 % de la sortie longue voulue, la course arrive trop tôt.
  const tropTot = visee !== null && r.longueKm < visee * 0.6;
  const monteeVoulue = monteeVisee(objectif);
  const tropPlat = monteeVoulue !== null && r.denivelePic < monteeVoulue * 0.6;

  function accepter() {
    setErreur(null);
    lancer(async () => {
      const resultat = await siPanne(accepterPlan({ objectif, reglages, ajuste: origine !== null }), { erreur: SANS_RESEAU });
      // Si tout va bien, le serveur ouvre le calendrier et rien ne revient ici.
      if (resultat?.erreur) setErreur(resultat.erreur);
    });
  }

  return (
    <div className="ecran-corps ecran-corps--etroit">
      {origine === null ? <Etapes etape={3} /> : null}
      <section className="carte">
        <div className="rangee">
          <span className="etiquette">{decrire(objectif)}</span>
          <span className="etiquette insecable">{dateCourte(plan.fin)}</span>
        </div>
        <div className="trio">
          <Chiffre taille="s" valeur={r.semaines} etiquette={r.semaines > 1 ? "Semaines" : "Semaine"} />
          <Chiffre taille="s" valeur={heuresMinutes(r.minutesPic * 60)} etiquette="Pic / sem." />
          <Chiffre taille="s" valeur={nombre(r.longueKm, 1)} unite="km" etiquette="Plus longue" />
        </div>
        <h2 className="question">Temps par semaine</h2>
        <Colonnes
          serrees
          description={`Temps d’entraînement par semaine, de ${heuresMinutes((r.minutes[0] ?? 0) * 60)} à ${heuresMinutes(r.minutesPic * 60)} au plus fort.`}
          colonnes={plan.semaines.map((s, i) => ({
            cle: s.lundi,
            hauteur: r.minutesPic > 0 ? r.minutes[i] / r.minutesPic : 0,
            ton: TONS_PHASE[s.phase].ton,
          }))}
        />
        {objectif.date ? <Legende entrees={Object.values(TONS_PHASE)} /> : null}
      </section>

      {tropTot ? (
        <Avertissement titre="Course proche pour ton niveau">
          <Chiffre taille="s" valeur={nombre(r.longueKm, 1)} unite="km" etiquette="Plus longue sans risque" />
          <Chiffre taille="s" valeur={nombre(visee, 0)} unite="km" etiquette="Souhaitée" />
        </Avertissement>
      ) : null}
      {tropPlat ? (
        <Avertissement titre="Pas assez de montée pour ta course">
          <Chiffre taille="s" valeur={nombre(r.denivelePic)} unite="m" etiquette="Plus grosse semaine" />
          <Chiffre taille="s" valeur={nombre(monteeVoulue)} unite="m" etiquette="Souhaitée" />
        </Avertissement>
      ) : null}

      <Semaines key={plan.debut} plan={plan} />

      {erreur ? <p role="alert" className="erreur">{erreur}</p> : null}
      <div className="actions">
        <button type="button" className="bouton" onClick={accepter} disabled={enCours} aria-busy={enCours}>
          {enCours ? "Un instant…" : "Mettre au calendrier"}
        </button>
        <Link
          href="/plan/objectif/ajuster"
          className="bouton bouton--second"
          onClick={() => {
            if (!brouillon.depart) modifierParcours({ brouillon: { ...brouillon, depart: reglages } });
          }}
        >
          Ajuster
        </Link>
      </div>
      <p className="discret">Les séances que tu as ajoutées ou modifiées toi-même ne bougent pas.</p>
    </div>
  );
}

/** Ce que le plan atteint, à côté de ce que la course demande. */
function Avertissement({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <section className="carte">
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span aria-hidden="true" className="conseil-signe fond-marine"><IconeAlerte /></span>
        <h2 className="etiquette">{titre}</h2>
      </div>
      <div className="duo">{children}</div>
    </section>
  );
}

/** Les séances, une semaine à la fois. */
function Semaines({ plan }: { plan: Plan }) {
  const [choisie, setChoisie] = useState(0);
  const i = Math.min(choisie, plan.semaines.length - 1);
  const semaine = plan.semaines[i];
  if (!semaine) return null;
  return (
    <section className="carte carte--pleine">
      <div className="ligne">
        <button type="button" className="bouton-carre" aria-label="Semaine précédente" disabled={i === 0} onClick={() => setChoisie(i - 1)}>
          <IconeGauche />
        </button>
        <div className="ligne-textes" style={{ textAlign: "center" }} aria-live="polite">
          <h2 className="etiquette">
            Semaine {i + 1}{semaine.allegee ? " · allégée" : ""}
          </h2>
          <span className="discret">
            {dateCourte(semaine.lundi)} au {dateCourte(ajouterJours(semaine.lundi, 6))}
          </span>
        </div>
        <button type="button" className="bouton-carre" aria-label="Semaine suivante" disabled={i === plan.semaines.length - 1} onClick={() => setChoisie(i + 1)}>
          <IconeDroite />
        </button>
      </div>
      <ul>
        {semaine.seances.map((s) => (
          <li key={s.date} className="ligne ligne--separee" style={{ justifyContent: "flex-start" }}>
            <strong style={{ width: 34, fontSize: 13 }}>{JOURS[rangDuJour(s.date)].court}</strong>
            <span aria-hidden="true" className={`puce fond-${TONS_SPORT[s.sport]}`} />
            <div>
              <strong>{s.titre}</strong>
              <p className="discret">{resumer(s)}</p>
            </div>
          </li>
        ))}
        {semaine.seances.length === 0 ? <li className="ligne ligne--separee">Repos</li> : null}
      </ul>
    </section>
  );
}

function decrire({ type, nom, distanceKm, deniveleM }: Objectif): string {
  return [
    nom || NOMS_OBJECTIF[type],
    distanceKm ? `${nombre(distanceKm, 1)} km` : null,
    deniveleM ? `${nombre(deniveleM)}\u00a0m\u00a0D+` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
