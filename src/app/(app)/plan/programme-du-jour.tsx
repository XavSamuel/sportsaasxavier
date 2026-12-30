import Link from "next/link";
import { lienDepart } from "@/domaines/entrainements/intervalles";
import type { JourCalendrier } from "@/domaines/plans/calendrier";
import { lireCalendrier } from "@/domaines/plans/prevues";
import { noterPanne } from "@/lib/donnees";
import { CarteEntree, cleEntree } from "./entree";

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
  return (
    <section className="carte large">
      <h2 className="titre-section">Au programme aujourd’hui</h2>
      {prevues.map((e) => {
        const depart = e.statut === "faite" ? null : lienDepart(e.prevue!.sport, e.prevue!.details);
        return (
          <div key={cleEntree(e)} className="pile">
            <CarteEntree entree={e} />
            {depart ? <Link href={depart} className="bouton">Commencer</Link> : null}
          </div>
        );
      })}
    </section>
  );
}
