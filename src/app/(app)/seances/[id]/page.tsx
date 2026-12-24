import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Attente, Chiffre, Entete, Jauge } from "@/composants/base";
import { ProfilDenivele } from "@/composants/graphiques";
import { Chrono, Espadrille, Haltere } from "@/composants/objets";
import { lireSeance, type Seance, type Tour } from "@/domaines/entrainements/exemples";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { ajouterJours, dateCourte } from "@/lib/dates";
import { allure, heuresMinutes, nombre } from "@/lib/formats";

export const metadata: Metadata = { title: "Séance" };

const TONS_ZONE = ["creme", "moutarde", "orange", "rouge", "bleu"] as const;

export default function PageSeance({ params }: PageProps<"/seances/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <Entete titre="Séance" objet={<Espadrille />} />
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
  const seance = await lireSeance(id, aujourdhui);
  if (!seance) notFound();

  const quand = seance.date === ajouterJours(aujourdhui, -1) ? "Hier" : dateCourte(seance.date);
  const source = seance.source === "coros" ? "COROS PACE 4" : "Saisie à la main";

  return (
    <>
      <Entete surtitre={`${quand} · ${source}`} titre={seance.titre} objet={objetDe(seance)} />
      <div className="ecran-corps">
        <section className="carte" aria-label="Résumé">
          <div className="trio">
            <Resume seance={seance} />
          </div>
        </section>
        {seance.profil.length > 0 ? (
          <section className="carte">
            <h2 className="titre-section">Profil</h2>
            <ProfilDenivele altitudes={seance.profil} distanceM={seance.distanceM} />
          </section>
        ) : null}
        {seance.zonesS.length > 0 ? <Zones zonesS={seance.zonesS} /> : null}
        {seance.tours.length > 0 ? <Tours tours={seance.tours} /> : null}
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
  const enNage = seance.sport === "natation";
  return (
    <>
      {seance.distanceM > 0 ? (
        <Chiffre
          valeur={enNage ? nombre(seance.distanceM) : nombre(seance.distanceM / 1000, 1)}
          unite={enNage ? "m" : "km"}
          etiquette="Distance"
        />
      ) : null}
      <Chiffre valeur={heuresMinutes(seance.dureeS)} etiquette="Durée" />
      {seance.deniveleM > 0 ? (
        <Chiffre valeur={nombre(seance.deniveleM)} unite="m" etiquette="D+" />
      ) : null}
      {seance.fcMoyenne ? <Chiffre valeur={seance.fcMoyenne} etiquette="FC moy." /> : null}
      {seance.distanceM > 0 ? (
        <Chiffre
          valeur={
            enNage
              ? allure(seance.dureeS, seance.distanceM * 10)
              : allure(seance.dureeS, seance.distanceM)
          }
          etiquette={enNage ? "/100 m" : "Allure /km"}
        />
      ) : null}
      <Chiffre valeur={nombre(seance.charge)} etiquette="Charge" />
    </>
  );
}

function Zones({ zonesS }: { zonesS: number[] }) {
  const max = Math.max(...zonesS);
  return (
    <section className="carte">
      <h2 className="titre-section">Zones cardio</h2>
      <ul className="pile">
        {zonesS.map((secondes, i) => (
          <li key={i} className="zone">
            <strong>Z{i + 1}</strong>
            <Jauge part={(secondes / max) * 90} ton={TONS_ZONE[i]} />
            <span>{heuresMinutes(secondes)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Tours({ tours }: { tours: Tour[] }) {
  return (
    <section className="carte carte--pleine">
      <div className="bandeau fond-bleu">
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
          {tours.map((t, i) => (
            <tr key={i}>
              <th scope="row">{i + 1}</th>
              <td>{nombre(t.distanceM / 1000, 1)} km</td>
              <td>{allure(t.dureeS, t.distanceM)} /km</td>
              <td>{t.fc}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
