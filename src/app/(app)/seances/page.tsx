import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Espadrille } from "@/composants/objets";
import { lireSeances, type Seance } from "@/domaines/entrainements/exemples";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { JOURS, dateCourte, lundiDe, rangDuJour } from "@/lib/dates";
import { heuresMinutes, nombre } from "@/lib/formats";

export const metadata: Metadata = { title: "Séances" };

export default function PageSeances() {
  return (
    <>
      <Entete surtitre="Ton journal" titre="Les séances" objet={<Espadrille />} />
      <Suspense fallback={<Attente />}>
        <Journal />
      </Suspense>
    </>
  );
}

async function Journal() {
  const seances = await lireSeances(await lireAujourdhui());
  const lundis = [...new Set(seances.map((s) => lundiDe(s.date)))];
  return (
    <div className="ecran-corps">
      <div className="actions large">
        <Link href="/seances/muscu" className="bouton">
          Commencer une séance de muscu
        </Link>
      </div>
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
  const details = [
    seance.distanceM > 0 ? `${nombre(seance.distanceM / 1000, 1)} km` : null,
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
