import type { Metadata } from "next";
import { Suspense } from "react";
import { Attente, Entete } from "@/composants/base";
import { Pomme } from "@/composants/objets";
import { ALIMENTS } from "@/domaines/nutrition/exemples";
import { REPAS, lireTypeRepas } from "@/domaines/nutrition/macros";
import { RechercheAliment } from "./recherche";

export const metadata: Metadata = { title: "Ajouter un aliment" };

export default function PageAjouter({ searchParams }: PageProps<"/nutrition/ajouter">) {
  return (
    <Suspense
      fallback={
        <>
          <Entete titre="Au menu" objet={<Pomme />} />
          <Attente />
        </>
      }
    >
      <Contenu searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenu({
  searchParams,
}: {
  searchParams: PageProps<"/nutrition/ajouter">["searchParams"];
}) {
  const { ajouterA } = REPAS[lireTypeRepas((await searchParams).repas)];
  return (
    <>
      <Entete surtitre={`Ajouter ${ajouterA}`} titre="Au menu" objet={<Pomme />} />
      <RechercheAliment aliments={ALIMENTS} ajouterA={ajouterA} />
    </>
  );
}
