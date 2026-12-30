import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Espadrille } from "@/composants/objets";
import { progressions, type Progression, type SeanceMuscu } from "@/domaines/entrainements/muscu";
import type { Seance } from "@/domaines/entrainements/seance";
import { lireSeances } from "@/domaines/entrainements/seances";
import { lireHistorique } from "@/domaines/entrainements/series";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import type { JourCalendrier } from "@/domaines/plans/calendrier";
import { lireCalendrier } from "@/domaines/plans/prevues";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { JOURS, dateCourte, lundiDe, rangDuJour } from "@/lib/dates";
import { noterPanne } from "@/lib/donnees";
import { heuresMinutes, mesures, nombre } from "@/lib/formats";
import { SeancesPretes } from "./pretes";
import { LigneProgression } from "./progression";

export const metadata: Metadata = { title: "Séances" };

export default function PageSeances() {
  return (
    <>
      <Entete surtitre="Ton journal" titre="Les séances" objet={<Espadrille />} exemple={false} />
      <Suspense fallback={<Attente />}>
        <Journal />
      </Suspense>
    </>
  );
}

async function Journal() {
  const aujourdhui = await lireAujourdhui();
  let seances: Seance[];
  let force: Progression[];
  let historique: SeanceMuscu[];
  let jours: JourCalendrier[];
  try {
    [seances, historique, jours] = await Promise.all([
      lireSeances(), lireHistorique(), lireCalendrier(aujourdhui, 7, aujourdhui),
    ]);
    force = progressions(historique);
  } catch (e) {
    await noterPanne("Journal", e);
    return (
      <div className="ecran-corps">
        <p className="note">La base de données ne répond pas. Réessaie dans un instant.</p>
      </div>
    );
  }
  const lundis = [...new Set(seances.map((s) => lundiDe(s.date)))];
  return (
    <div className="ecran-corps">
      <SeancesPretes jours={jours} historique={historique} aujourdhui={aujourdhui} />
      {force.length > 0 ? (
        <section className="carte carte--pleine large">
          <div className="bandeau fond-orange">
            <h2>Ta force</h2>
            <span>Meilleure série</span>
          </div>
          {force.slice(0, 5).map((p) => (
            <LigneProgression key={p.nom} progression={p} />
          ))}
        </section>
      ) : null}
      {seances.length === 0 ? (
        <section className="carte large">
          <h2 className="titre-section">Aucune séance pour l’instant</h2>
          <p>Connecte ta montre COROS pour voir tes séances ici.</p>
          <Link href="/reglages" className="lien">Ouvrir les réglages</Link>
        </section>
      ) : null}
      {lundis.map((lundi) => (
        <section key={lundi} className="pile">
          <h2 className="titre-section">Semaine du {dateCourte(lundi)}</h2>
          {seances
            .filter((s) => lundiDe(s.date) === lundi)
            .map((s) => (
              <LigneSeance key={s.id} seance={s} />
            ))}
        </section>
      ))}
    </div>
  );
}

function LigneSeance({ seance }: { seance: Seance }) {
  const distance = mesures(seance.sport, seance.dureeS, seance.distanceM);
  const details = [
    seance.distanceM > 0 ? `${distance.distance} ${distance.unite}` : null,
    heuresMinutes(seance.dureeS),
    seance.deniveleM > 0 ? `${nombre(seance.deniveleM)} m D+` : null,
  ].filter(Boolean);
  return (
    <Link href={`/seances/${seance.id}`} className="jour">
      <span className={`jour-date fond-${TONS_SPORT[seance.sport]}`}>
        <span>{JOURS[rangDuJour(seance.date)].court}</span>
        <span className="chiffre chiffre--s">{Number(seance.date.slice(8))}</span>
      </span>
      <span className="jour-corps">
        <span className="jour-textes">
          <span className="etiquette">{NOMS_SPORT[seance.sport]}</span>
          <strong>{seance.titre}</strong>
          <span className="discret">{details.join(" · ")}</span>
        </span>
      </span>
    </Link>
  );
}
