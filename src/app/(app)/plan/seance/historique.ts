import "server-only";
import type { SeanceMuscu } from "@/domaines/entrainements/muscu";
import { lireHistorique } from "@/domaines/entrainements/series";

/** Les charges passées aident à bâtir ; sans elles, le formulaire marche quand même. */
export async function historiqueOuRien(): Promise<SeanceMuscu[]> {
  try {
    return await lireHistorique();
  } catch (e) {
    console.error("Historique de muscu :", e);
    return [];
  }
}
