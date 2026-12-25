import type { Metadata } from "next";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Espadrille } from "@/composants/objets";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { FormulaireObjectif } from "./formulaire";

export const metadata: Metadata = { title: "Nouvel objectif" };

export default function PageObjectif() {
  return (
    <>
      <Entete surtitre="Nouvel objectif" titre="Ta prochaine course" objet={<Espadrille />} exemple={false} />
      <Suspense fallback={<Attente />}>
        <Contenu />
      </Suspense>
    </>
  );
}

async function Contenu() {
  return <FormulaireObjectif aujourdhui={await lireAujourdhui()} />;
}
