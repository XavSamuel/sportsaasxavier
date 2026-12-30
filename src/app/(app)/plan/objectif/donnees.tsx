import "server-only";
import type { ReactNode } from "react";
import type { Contexte } from "@/domaines/plans/demande";
import { lireContexte } from "@/domaines/plans/plans";
import { lireAujourdhui } from "@/lib/aujourdhui";
import { noterPanne } from "@/lib/donnees";

/** Lit les vraies séances et le calendrier, puis affiche l'étape du parcours. */
export async function AvecContexte({ children }: { children: (contexte: Contexte) => ReactNode }) {
  const aujourdhui = await lireAujourdhui();
  let contexte: Contexte | null = null;
  try {
    contexte = await lireContexte(aujourdhui);
  } catch (e) {
    await noterPanne("Objectif", e);
  }
  if (!contexte) {
    return (
      <div className="ecran-corps ecran-corps--etroit">
        <p className="note">La base de données ne répond pas. Réessaie dans un instant.</p>
      </div>
    );
  }
  return children(contexte);
}
