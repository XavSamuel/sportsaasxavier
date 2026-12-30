import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Deroule, estVide } from "@/app/(app)/plan/seance/deroule";
import { historiqueOuRien } from "@/app/(app)/plan/seance/historique";
import { Attente, Entete } from "@/composants/base";
import { Haltere } from "@/composants/objets";
import { NOMS_SPORT, TONS_SPORT } from "@/domaines/entrainements/sports";
import { placer } from "@/domaines/plans/modele";
import { lireModele } from "@/domaines/plans/modeles";
import { resumer } from "@/domaines/plans/prevue";
import { preparerDepart } from "@/domaines/plans/programme";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { ajouterJours } from "@/lib/dates";
import { Planifier } from "../gestes";

export const metadata: Metadata = { title: "Séance gardée" };

export default function PageModele({ params }: PageProps<"/seances/bibliotheque/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <Entete titre="Séance" objet={<Haltere />} exemple={false} />
          <Attente />
        </>
      }
    >
      <Contenu params={params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: PageProps<"/seances/bibliotheque/[id]">["params"] }) {
  const { id } = await params;
  const aujourdhui = await lireAujourdhui();
  const [modele, historique] = await Promise.all([lireModele(id), historiqueOuRien()]);
  if (!modele) notFound();
  const depart = preparerDepart(placer(modele, aujourdhui), historique);
  const resume = resumer(modele);
  return (
    <>
      <Entete surtitre="Ma bibliothèque" titre={modele.titre} objet={<Haltere />} exemple={false} />
      <div className="ecran-corps ecran-corps--etroit">
        <Planifier id={id} jours={Array.from({ length: 7 }, (_, i) => ajouterJours(aujourdhui, i))} />
        <Link href={`/plan/seance/nouvelle?modele=${id}&date=${aujourdhui}`} className="lien">
          Un autre jour, ou la changer avant
        </Link>
        <section className="carte carte--pleine">
          <div className={`bandeau fond-${TONS_SPORT[modele.sport]}`}>
            <h2>{NOMS_SPORT[modele.sport]}</h2>
            {resume ? <span>{resume}</span> : null}
          </div>
          {depart ? <Deroule programme={depart.programme} /> : null}
          {modele.details && (modele.programme || !depart || estVide(depart)) ? (
            <p className="ligne batir-notes">{modele.details}</p>
          ) : null}
        </section>
        <div className="actions">
          <Link href={`/seances/bibliotheque/${id}/modifier`} className="bouton bouton--second">Modifier</Link>
        </div>
        <Link href="/seances/bibliotheque" className="lien">Voir toute ma bibliothèque</Link>
      </div>
    </>
  );
}
