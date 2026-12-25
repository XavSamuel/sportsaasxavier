import type { JourCalendrier } from "@/domaines/plans/calendrier";
import { lireCalendrier } from "@/domaines/plans/prevues";
import { CarteEntree, cleEntree } from "./entree";

/** Séances prévues aujourd'hui, pour l'accueil. Rien si la journée est libre. */
export async function ProgrammeDuJour({ aujourdhui }: { aujourdhui: string }) {
  let jour: JourCalendrier;
  try {
    [jour] = await lireCalendrier(aujourdhui, 1, aujourdhui);
  } catch (e) {
    console.error("Programme du jour :", e);
    return null;
  }
  const prevues = jour.entrees.filter((e) => e.prevue);
  if (prevues.length === 0) return null;
  return (
    <section className="carte large">
      <h2 className="titre-section">Au programme aujourd’hui</h2>
      {prevues.map((e) => (
        <CarteEntree key={cleEntree(e)} entree={e} />
      ))}
    </section>
  );
}
