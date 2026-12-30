import type { Metadata } from "next";
import { Suspense } from "react";
import { FormulaireSeance } from "@/app/(app)/plan/seance/formulaire";
import { historiqueOuRien } from "@/app/(app)/plan/seance/historique";
import { Attente, Entete } from "@/composants/base";
import { Haltere } from "@/composants/objets";

export const metadata: Metadata = { title: "Créer une séance" };

const VIDE = { sport: "muscu", titre: "", date: "", heures: "", minutes: "", distance: "", denivele: "", details: "" };

export default function PageNouveauModele() {
  return (
    <>
      <Entete surtitre="Ma bibliothèque" titre="Créer une séance" objet={<Haltere />} exemple={false} />
      <Suspense fallback={<Attente />}>
        <Contenu />
      </Suspense>
    </>
  );
}

async function Contenu() {
  const historique = await historiqueOuRien();
  return (
    <div className="ecran-corps ecran-corps--etroit">
      <FormulaireSeance pour="bibliotheque" depart={VIDE} historique={historique} retour="/seances/bibliotheque" />
    </div>
  );
}
