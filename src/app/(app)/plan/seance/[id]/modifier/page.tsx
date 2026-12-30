import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { modelesOuRien } from "@/app/(app)/seances/bibliotheque/lecture";
import { Attente, Entete } from "@/composants/base";
import { Kettlebell } from "@/composants/objets";
import { versSaisie } from "@/domaines/plans/prevue";
import { lirePrevue } from "@/domaines/plans/prevues";
import { dateLongue } from "@/lib/dates";
import { avecProgramme } from "../../depart";
import { FormulaireSeance } from "../../formulaire";
import { Enlever } from "../../gestes";
import { historiqueOuRien } from "../../historique";

export const metadata: Metadata = { title: "Modifier la séance" };

export default function PageModifier({ params }: PageProps<"/plan/seance/[id]/modifier">) {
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

async function Contenu({ params }: { params: PageProps<"/plan/seance/[id]/modifier">["params"] }) {
  const { id } = await params;
  await connection();
  const [prevue, historique, modeles] = await Promise.all([lirePrevue(id), historiqueOuRien(), modelesOuRien()]);
  if (!prevue) notFound();
  const depart = versSaisie(avecProgramme(prevue, historique));
  return (
    <>
      <Entete surtitre={dateLongue(prevue.date)} titre="Modifier" objet={<Kettlebell />} exemple={false} />
      <div className="ecran-corps ecran-corps--etroit">
        {/* La clé recharge les champs quand la séance a changé dans la base. */}
        <FormulaireSeance
          key={JSON.stringify(depart)}
          id={id}
          depart={depart}
          historique={historique}
          retour={`/plan/seance/${id}`}
          garder={modeles !== null}
        />
        <Enlever id={id} date={prevue.date} />
      </div>
    </>
  );
}
