import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Partir } from "@/app/(app)/seances/partir";
import { Attente, Entete } from "@/composants/base";
import { Kettlebell } from "@/composants/objets";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import { resumer } from "@/domaines/plans/prevue";
import { lireFaite, lirePrevue } from "@/domaines/plans/prevues";
import { preparerDepart } from "@/domaines/plans/programme";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { JOURS, ajouterJours, dateLongue, rangDuJour } from "@/lib/dates";
import { Garder } from "@/app/(app)/seances/bibliotheque/gestes";
import { trouverPareille } from "@/domaines/plans/modele";
import { avecProgramme } from "../depart";
import { Deroule, estVide } from "../deroule";
import { Cocher } from "../gestes";
import { modelesOuRien } from "../../../seances/bibliotheque/lecture";
import { historiqueOuRien } from "../historique";

export const metadata: Metadata = { title: "Séance prévue" };

export default function PageSeancePrevue({ params }: PageProps<"/plan/seance/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <Entete titre="Séance" objet={<Kettlebell />} exemple={false} />
          <Attente />
        </>
      }
    >
      <Contenu params={params} />
    </Suspense>
  );
}

/** Une séance bâtie : on la regarde, on part. La modifier est un autre écran. */
async function Contenu({ params }: { params: PageProps<"/plan/seance/[id]">["params"] }) {
  const { id } = await params;
  const aujourdhui = await lireAujourdhui();
  const [prevue, historique, modeles] = await Promise.all([lirePrevue(id), historiqueOuRien(), modelesOuRien()]);
  if (!prevue) notFound();
  const faite = await lireFaite(prevue, aujourdhui);
  const depart = preparerDepart(prevue, historique);
  const resume = resumer(prevue);
  const gardee = modeles && trouverPareille(modeles, avecProgramme(prevue, historique));

  return (
    <>
      <Entete surtitre={dateLongue(prevue.date)} titre={prevue.titre} objet={<Kettlebell />} exemple={false} />
      <div className="ecran-corps ecran-corps--etroit">
        {faite ? (
          <p className="note">
            Déjà faite{faite.date === prevue.date ? "" : ` ${JOURS[rangDuJour(faite.date)].nom}`}, d’après tes séances.{" "}
            <Link href={`/seances/${faite.id}`} className="lien">Voir la séance</Link>
          </p>
        ) : depart && !prevue.faite ? (
          <Partir seance={depart} />
        ) : null}
        <section className="carte carte--pleine">
          <div className={`bandeau fond-${TONS_SPORT[prevue.sport]}`}>
            <h2>{NOMS_SPORT[prevue.sport]}</h2>
            {resume ? <span>{resume}</span> : null}
          </div>
          {depart ? <Deroule programme={depart.programme} /> : null}
          {prevue.details && (prevue.programme || !depart || estVide(depart)) ? (
            <p className="ligne batir-notes">{prevue.details}</p>
          ) : null}
        </section>
        <div className="actions">
          <Link href={`/plan/seance/${id}/modifier`} className="bouton bouton--second">Modifier</Link>
          <Link
            href={`/plan/seance/nouvelle?copie=${id}&date=${ajouterJours(prevue.date, 7)}`}
            className="bouton bouton--second bouton--discret"
          >
            Copier
          </Link>
        </div>
        {!faite && prevue.date <= aujourdhui ? <Cocher id={id} date={prevue.date} faite={prevue.faite} /> : null}
        {gardee ? (
          <Link href={`/seances/bibliotheque/${gardee.id}`} className="lien">Dans ta bibliothèque</Link>
        ) : modeles ? (
          <Garder id={id} />
        ) : null}
        <Link href={`/plan?semaine=${prevue.date}`} className="lien">Voir la semaine</Link>
      </div>
    </>
  );
}
