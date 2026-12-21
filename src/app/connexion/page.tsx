import type { Metadata } from "next";
import { Suspense } from "react";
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
    <main className="page-centree">
      <h1>Sport</h1>
      <Suspense fallback={<FormulaireConnexion />}>
        <Formulaire searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
