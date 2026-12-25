import type { Metadata } from "next";
import { Suspense } from "react";
import { Rayures } from "@/composants/base";
import { Haltere } from "@/composants/objets";
import { FormulaireConnexion } from "./formulaire";

export const metadata: Metadata = { title: "Connexion" };

async function Formulaire({
  searchParams,
}: {
  searchParams: PageProps<"/connexion">["searchParams"];
}) {
  const { suite } = await searchParams;
  return (
    <FormulaireConnexion suite={typeof suite === "string" ? suite : undefined} />
  );
}

export default function PageConnexion({ searchParams }: PageProps<"/connexion">) {
  return (
    <main className="connexion">
      <div className="entete">
        <div className="entete-ligne">
          <div className="entete-textes">
            <h1>Sport</h1>
          </div>
          <div className="entete-objet">
            <Haltere />
          </div>
        </div>
        <Rayures />
      </div>
      <Suspense fallback={<FormulaireConnexion />}>
        <Formulaire searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
