import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { ActionAVenir } from "@/composants/controles";
import { IconeCoche, IconeCroix } from "@/composants/icones";
import { Kettlebell } from "@/composants/objets";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import { lireSemaine } from "@/domaines/plans/exemples";
import { totauxSemaine, type JourDeSemaine } from "@/domaines/plans/semaine";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { JOURS, ajouterJours, dateCourte, lundiDe, numeroSemaine } from "@/lib/dates";
import { CarteObjectif } from "./carte-objectif";

export const metadata: Metadata = { title: "Plan" };

export default function PagePlan({ searchParams }: PageProps<"/plan">) {
  return (
    <Suspense
      fallback={
        <>
          <Entete titre="Le programme" objet={<Kettlebell />} />
          <Attente />
        </>
      }
    >
      <Programme searchParams={searchParams} />
    </Suspense>
  );
}

async function Programme({ searchParams }: { searchParams: PageProps<"/plan">["searchParams"] }) {
  const prochaine = (await searchParams).semaine === "prochaine";
  const aujourdhui = await lireAujourdhui();
  const lundi = ajouterJours(lundiDe(aujourdhui), prochaine ? 7 : 0);
  const semaine = await lireSemaine(lundi, aujourdhui);
  const { faites, prevues } = totauxSemaine(semaine);

  return (
    <>
      <Entete
        surtitre={`Semaine ${numeroSemaine(lundi)}`}
        titre="Le programme"
        objet={<Kettlebell />}
      />
      <div className="ecran-corps">
        <CarteObjectif aujourdhui={aujourdhui} />
        <section className="pile">
          <div className="rangee">
            <h2 className="titre-section">Semaine du {dateCourte(lundi)}</h2>
            <span>{prochaine ? `${prevues} jours prévus` : `${faites} / ${prevues} faites`}</span>
          </div>
          <ol className="pile" style={{ margin: 0, padding: 0, listStyle: "none" }}>
            {semaine.map((jour, i) => (
              <Jour key={jour.date} jour={jour} nomJour={JOURS[i].court} />
            ))}
          </ol>
          <Link href={prochaine ? "/plan" : "/plan?semaine=prochaine"} className="lien">
            {prochaine ? "Revenir à cette semaine" : "Voir la semaine prochaine"}
          </Link>
          <div className="actions">
            <ActionAVenir message="Pas encore branché : l’envoi à la montre arrive avec la connexion COROS.">
              Envoyer la semaine à la montre
            </ActionAVenir>
          </div>
        </section>
      </div>
    </>
  );
}

function Jour({ jour, nomJour }: { jour: JourDeSemaine; nomJour: string }) {
  const contenu = (
    <>
      <span className={`jour-date fond-${TONS_SPORT[jour.sport]}`}>
        <span>{nomJour}</span>
        <span className="chiffre chiffre--s">{Number(jour.date.slice(8))}</span>
      </span>
      <span className="jour-corps">
        <span className="jour-textes">
          <span className="etiquette">{NOMS_SPORT[jour.sport]}</span>
          <strong>{jour.titre}</strong>
          <span className="discret">{jour.resume}</span>
        </span>
        <Statut statut={jour.statut} />
      </span>
    </>
  );
  const classe = jour.statut === "aujourdhui" ? "jour jour--aujourdhui" : "jour";
  return (
    <li>
      {jour.statut === "faite" && jour.seanceId ? (
        <Link href={`/seances/${jour.seanceId}`} className={classe}>
          {contenu}
        </Link>
      ) : (
        <div className={classe}>{contenu}</div>
      )}
    </li>
  );
}

function Statut({ statut }: { statut: JourDeSemaine["statut"] }) {
  switch (statut) {
    case "faite":
      return (
        <span role="img" aria-label="Fait" className="rond rond--fait">
          <IconeCoche taille={14} />
        </span>
      );
    case "sautee":
      return (
        <span role="img" aria-label="Sauté" className="rond rond--vide">
          <IconeCroix taille={12} />
        </span>
      );
    case "aujourdhui":
      return <span className="pastille fond-orange">Auj.</span>;
    case "prevue":
      return <span role="img" aria-label="Prévu" className="rond rond--vide" />;
  }
}
