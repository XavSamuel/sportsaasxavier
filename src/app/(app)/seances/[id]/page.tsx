import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Attente, Chiffre, Entete } from "@/composants/base";
import { ProfilDenivele } from "@/composants/graphiques";
import { Chrono, Espadrille, Haltere } from "@/composants/objets";
import type { Seance, Tour } from "@/domaines/entrainements/seance";
import { lireSeance } from "@/domaines/entrainements/seances";
import { TONS_SPORT } from "@/domaines/entrainements/sports";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { ajouterJours, dateCourte } from "@/lib/dates";
import { heuresMinutes, mesures, nombre } from "@/lib/formats";

export const metadata: Metadata = { title: "Séance" };

const SOURCES = {
  coros: "COROS PACE 4",
  manuel: "Saisie à la main",
  import_fit: "Fichier FIT",
} as const;

export default function PageSeance({ params }: PageProps<"/seances/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <Entete titre="Séance" objet={<Espadrille />} exemple={false} />
          <Attente />
        </>
      }
    >
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: PageProps<"/seances/[id]">["params"] }) {
  const { id } = await params;
  const aujourdhui = await lireAujourdhui();
  const seance = await lireSeance(id);
  if (!seance) notFound();

  const quand = seance.date === ajouterJours(aujourdhui, -1) ? "Hier" : dateCourte(seance.date);

  return (
    <>
      <Entete surtitre={`${quand} · ${SOURCES[seance.source]}`} titre={seance.titre} objet={objetDe(seance)} exemple={false} />
      <div className="ecran-corps">
        <section className="carte" aria-label="Résumé">
          <div className="trio">
            <Resume seance={seance} />
          </div>
        </section>
        {seance.profil.length > 0 ? (
          <section className="carte">
            <h2 className="titre-section">Profil</h2>
            <ProfilDenivele altitudes={seance.profil} distanceM={seance.distanceM} ton={TONS_SPORT[seance.sport]} />
          </section>
        ) : null}
        {seance.tours.length > 0 ? <Tours tours={seance.tours} sport={seance.sport} /> : null}
      </div>
    </>
  );
}

function objetDe({ sport }: Seance) {
  if (sport === "muscu") return <Haltere />;
  if (sport === "natation") return <Chrono />;
  return <Espadrille />;
}

function Resume({ seance }: { seance: Seance }) {
  const m = mesures(seance.sport, seance.dureeS, seance.distanceM);
  return (
    <>
      {seance.distanceM > 0 ? (
        <Chiffre valeur={m.distance} unite={m.unite} etiquette="Distance" />
      ) : null}
      <Chiffre valeur={heuresMinutes(seance.dureeS)} etiquette="Durée" />
      {seance.deniveleM > 0 ? (
        <Chiffre valeur={nombre(seance.deniveleM)} unite="m" etiquette="D+" />
      ) : null}
      {seance.fcMoyenne ? <Chiffre valeur={seance.fcMoyenne} etiquette="FC moy." /> : null}
      {seance.distanceM > 0 ? (
        <Chiffre valeur={m.allure} unite={m.uniteAllure} etiquette="Allure" />
      ) : null}
    </>
  );
}

function Tours({ tours, sport }: { tours: Tour[]; sport: Seance["sport"] }) {
  return (
    <section className="carte carte--pleine">
      <div className={`bandeau fond-${TONS_SPORT[sport]}`}>
        <h2>Tours</h2>
      </div>
      <table className="tableau">
        <thead>
          <tr>
            <th scope="col" className="etiquette">N°</th>
            <th scope="col" className="etiquette">Dist.</th>
            <th scope="col" className="etiquette">Allure</th>
            <th scope="col" className="etiquette">FC</th>
          </tr>
        </thead>
        <tbody>
          {tours.map((t, i) => {
            const m = mesures(sport, t.dureeS, t.distanceM);
            return (
              <tr key={i}>
                <th scope="row">{i + 1}</th>
                <td>
                  {m.distance} {m.unite}
                </td>
                <td>
                  {m.allure} {m.uniteAllure}
                </td>
                <td>{t.fc ?? "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}
