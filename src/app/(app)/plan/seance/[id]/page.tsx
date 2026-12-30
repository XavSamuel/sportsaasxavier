import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Partir } from "@/app/(app)/seances/partir";
import { Attente, Entete } from "@/composants/base";
import { MOMENTS } from "@/composants/moments";
import { Kettlebell } from "@/composants/objets";
import { etapes } from "@/domaines/entrainements/intervalles";
import { resumerSeries } from "@/domaines/entrainements/muscu";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import { resumer } from "@/domaines/plans/prevue";
import { lireFaite, lirePrevue } from "@/domaines/plans/prevues";
import { preparerDepart, type SeancePrete } from "@/domaines/plans/programme";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { JOURS, ajouterJours, dateLongue, rangDuJour } from "@/lib/dates";
import { minutesSecondes } from "@/lib/formats";
import { Cocher } from "../gestes";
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
  const [prevue, historique] = await Promise.all([lirePrevue(id), historiqueOuRien()]);
  if (!prevue) notFound();
  const faite = await lireFaite(prevue, aujourdhui);
  const depart = preparerDepart(prevue, historique);
  const resume = resumer(prevue);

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
        <Link href={`/plan?semaine=${prevue.date}`} className="lien">Voir la semaine</Link>
      </div>
    </>
  );
}

const estVide = ({ programme }: SeancePrete) => programme.genre === "muscu" && programme.exercices.length === 0;

function Deroule({ programme }: { programme: SeancePrete["programme"] }) {
  if (programme.genre === "muscu") {
    return programme.exercices.map((e, i) => (
      <div key={i} className="ligne">
        <strong className="ligne-textes">{e.nom}</strong>
        <span>{resumerSeries(e)}</span>
      </div>
    ));
  }
  const { fois, recupS } = programme.reglages;
  // Les répétitions tiennent en une ligne d'effort et une de récup.
  return etapes({ ...programme.reglages, fois: Math.min(2, fois) })
    .filter((e) => !e.rang.startsWith("2 /"))
    .map((e, i) => (
      <div key={i} className="ligne">
        <span aria-hidden="true" className={`puce moment--${MOMENTS[e.genre]}`} />
        <strong className="ligne-textes">{e.nom}</strong>
        <span>
          {e.genre === "effort" ? `${fois} × ` : e.genre === "recup" && recupS > 0 ? `${fois - 1} × ` : ""}
          {e.dureeS ? minutesSecondes(e.dureeS) : "sans minuterie"}
        </span>
      </div>
    ));
}
