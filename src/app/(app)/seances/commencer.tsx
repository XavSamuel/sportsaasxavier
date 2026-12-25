"use client";

import Link from "next/link";
import { intervallesEnCours, muscuEnCours } from "./en-cours";

/** Les deux entraînements à suivre dans l'app ; une séance commencée se reprend. */
export function Commencer() {
  const muscu = muscuEnCours.useValeur();
  const intervalles = intervallesEnCours.useValeur();
  return (
    <div className="actions large">
      <Link href="/seances/muscu" className="bouton">{muscu ? "Reprendre la muscu" : "Muscu"}</Link>
      <Link href="/seances/intervalles" className="bouton">
        {intervalles ? "Reprendre les intervalles" : "Intervalles"}
      </Link>
    </div>
  );
}
