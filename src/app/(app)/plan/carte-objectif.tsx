import { Suspense } from "react";
import { lirePlanActif, type PlanActif } from "@/domaines/plans/plans";
import { noterPanne } from "@/lib/donnees";
import { CartePlan } from "./carte-plan";

/** Plan en cours, lu dans la base. */
export function CarteObjectif({ aujourdhui }: { aujourdhui: string }) {
  return (
    <Suspense fallback={<div className="attente" role="status" aria-label="Chargement" />}>
      <Contenu aujourdhui={aujourdhui} />
    </Suspense>
  );
}

async function Contenu({ aujourdhui }: { aujourdhui: string }) {
  let plan: PlanActif | null;
  try {
    plan = await lirePlanActif();
  } catch (e) {
    await noterPanne("Objectif", e);
    return <p className="note">Ton objectif ne s’affiche pas. Réessaie dans un instant.</p>;
  }
  return <CartePlan aujourdhui={aujourdhui} plan={plan} />;
}
