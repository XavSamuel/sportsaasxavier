import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Kettlebell } from "@/composants/objets";
import { lienDepart } from "@/domaines/entrainements/intervalles";
import { versSaisie } from "@/domaines/plans/prevue";
import { lireCalendrier, lirePrevue } from "@/domaines/plans/prevues";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { ajouterJours, dateLongue } from "@/lib/dates";
import { FormulaireSeance } from "../formulaire";
import { Cocher, Enlever } from "../gestes";

export const metadata: Metadata = { title: "Modifier la séance" };

export default function PageSeancePrevue({ params }: PageProps<"/plan/seance/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <Entete titre="Modifier" objet={<Kettlebell />} exemple={false} />
          <Attente />
        </>
      }
    >
      <Contenu params={params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: PageProps<"/plan/seance/[id]">["params"] }) {
  const { id } = await params;
  const aujourdhui = await lireAujourdhui();
  const prevue = await lirePrevue(id);
  if (!prevue) notFound();
  const [jour] = await lireCalendrier(prevue.date, 1, aujourdhui);
  const faite = jour.entrees.find((e) => e.prevue?.id === id)?.faite;

  const depart = versSaisie(prevue);
  const commencer =
    prevue.date === aujourdhui && !prevue.faite ? lienDepart(prevue.sport, prevue.details) : null;

  return (
    <>
      <Entete surtitre={dateLongue(prevue.date)} titre="Modifier" objet={<Kettlebell />} exemple={false} />
      <div className="ecran-corps ecran-corps--etroit">
        {faite ? (
          <p className="note">
            Déjà faite, d’après tes séances.{" "}
            <Link href={`/seances/${faite.id}`} className="lien">Voir la séance</Link>
          </p>
        ) : prevue.date <= aujourdhui ? (
          <>
            {commencer ? <Link href={commencer} className="bouton">Commencer</Link> : null}
            <Cocher id={id} date={prevue.date} faite={prevue.faite} />
          </>
        ) : null}
        {/* La clé recharge les champs quand la séance a changé dans la base. */}
        <FormulaireSeance
          key={JSON.stringify(depart)}
          id={id}
          depart={depart}
          retour={`/plan?semaine=${prevue.date}`}
        />
        <Link href={`/plan/seance/nouvelle?copie=${id}&date=${ajouterJours(prevue.date, 7)}`} className="lien">
          Copier vers un autre jour
        </Link>
        <Enlever id={id} date={prevue.date} />
      </div>
    </>
  );
}
