"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { SeancePrete } from "@/domaines/plans/programme";
import { preparerSon } from "@/lib/sons";
import { intervallesEnCours, muscuEnCours } from "./en-cours";

/**
 * Lance une séance déjà bâtie, en plein écran d'un seul geste. Une séance
 * commencée se reprend : une autre ne peut pas l'écraser. `reprise` à faux quand
 * l'écran propose déjà de reprendre.
 */
export function Partir({ seance, reprise = true }: { seance: SeancePrete; reprise?: boolean }) {
  const routeur = useRouter();
  const muscu = muscuEnCours.useValeur();
  const intervalles = intervallesEnCours.useValeur();
  const { prevue, titre, programme } = seance;
  const vide = programme.genre === "muscu" && programme.exercices.length === 0;

  function partir(pleinEcran: boolean) {
    preparerSon();
    const debut = Date.now();
    const commun = { cle: crypto.randomUUID(), prevue, titre, debut };
    if (programme.genre === "muscu") {
      muscuEnCours.ecrire({
        ...commun,
        derniereSerie: debut,
        reposS: programme.reposS,
        reposFin: null,
        effortFin: null,
        pleinEcran: pleinEcran && !vide,
        exercices: programme.exercices,
      });
      routeur.push("/seances/muscu");
    } else {
      intervallesEnCours.ecrire({
        ...commun,
        sport: programme.sport,
        reglages: programme.reglages,
        avancement: { etape: 0, depuis: debut, pauseA: null, ecouleMs: 0 },
        pleinEcran,
      });
      routeur.push("/seances/intervalles");
    }
  }

  if (muscu || intervalles) {
    if (!reprise) return null;
    const enCours = (muscu ?? intervalles)!;
    return (
      <Link href={muscu ? "/seances/muscu" : "/seances/intervalles"} className="bouton">
        {enCours.prevue === prevue ? "Reprendre" : `Reprendre d’abord ${enCours.titre || "la séance en cours"}`}
      </Link>
    );
  }
  return (
    <div className="actions">
      <button type="button" className="bouton" onClick={() => partir(true)}>Partir</button>
      {vide ? null : (
        <button type="button" className="bouton bouton--second" onClick={() => partir(false)}>En liste</button>
      )}
    </div>
  );
}

/** Rappel en haut de l'onglet : une séance commencée ne doit pas se perdre. */
export function SeanceEnCours() {
  const muscu = muscuEnCours.useValeur();
  const intervalles = intervallesEnCours.useValeur();
  return (
    <>
      {muscu ? <Link href="/seances/muscu" className="bouton large">Reprendre {muscu.titre || "ta muscu"}</Link> : null}
      {intervalles ? (
        <Link href="/seances/intervalles" className="bouton large">Reprendre {intervalles.titre || "tes intervalles"}</Link>
      ) : null}
    </>
  );
}
