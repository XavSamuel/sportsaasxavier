import type { JourCalendrier } from "@/domaines/plans/calendrier";
import { lireCalendrier } from "@/domaines/plans/prevues";
import { preparerDepart } from "@/domaines/plans/programme";
import { Partir } from "../seances/partir";
import { noterPanne } from "@/lib/donnees";
import { CarteEntree, cleEntree } from "./entree";
import { historiqueOuRien } from "./seance/historique";

/** Séances prévues aujourd'hui, pour l'accueil. Rien si la journée est libre. */
export async function ProgrammeDuJour({ aujourdhui }: { aujourdhui: string }) {
  let jour: JourCalendrier;
  try {
    [jour] = await lireCalendrier(aujourdhui, 1, aujourdhui);
  } catch (e) {
    await noterPanne("Programme du jour", e);
    return null;
  }
  const prevues = jour.entrees.filter((e) => e.prevue);
  if (prevues.length === 0) return null;
  const historique = await historiqueOuRien();
  return (
    <section className="carte large">
      <h2 className="titre-section">Au programme aujourd’hui</h2>
      {prevues.map((e) => {
        const depart = e.statut === "faite" ? null : preparerDepart(e.prevue!, historique);
        return (
          <div key={cleEntree(e)} className="pile">
            <CarteEntree entree={e} />
            {depart ? <Partir seance={depart} /> : null}
          </div>
        );
      })}
    </section>
  );
}
