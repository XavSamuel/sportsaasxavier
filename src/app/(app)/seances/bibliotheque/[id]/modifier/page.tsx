import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { FormulaireSeance } from "@/app/(app)/plan/seance/formulaire";
import { historiqueOuRien } from "@/app/(app)/plan/seance/historique";
import { Attente, Entete } from "@/composants/base";
import { Haltere } from "@/composants/objets";
import { lireModele } from "@/domaines/plans/modeles";
import { versSaisie } from "@/domaines/plans/prevue";
import { EnleverModele } from "../../gestes";

export const metadata: Metadata = { title: "Modifier la séance gardée" };

export default function PageModifierModele({ params }: PageProps<"/seances/bibliotheque/[id]/modifier">) {
  return (
    <>
      <Entete surtitre="Ma bibliothèque" titre="Modifier" objet={<Haltere />} exemple={false} />
      <Suspense fallback={<Attente />}>
        <Contenu params={params} />
      </Suspense>
    </>
  );
}

async function Contenu({ params }: { params: PageProps<"/seances/bibliotheque/[id]/modifier">["params"] }) {
  const { id } = await params;
  await connection();
  const [modele, historique] = await Promise.all([lireModele(id), historiqueOuRien()]);
  if (!modele) notFound();
  const depart = versSaisie({ ...modele, date: "" });
  return (
    <div className="ecran-corps ecran-corps--etroit">
      <p className="note">Les séances déjà au calendrier ne changent pas.</p>
      {/* La clé recharge les champs quand la séance a changé dans la base. */}
      <FormulaireSeance
        key={JSON.stringify(depart)}
        pour="bibliotheque"
        id={id}
        depart={depart}
        historique={historique}
        retour={`/seances/bibliotheque/${id}`}
      />
      <EnleverModele id={id} />
    </div>
  );
}
