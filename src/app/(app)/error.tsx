"use client";

import Link from "next/link";
import { useEffect } from "react";
import { HorsPiste } from "@/composants/hors-piste";

export default function Panne({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <HorsPiste titre="Petite crampe" texte="Cette page n’a pas pu s’afficher. Réessaie dans un instant.">
      <button type="button" className="bouton" onClick={() => retry()}>Réessayer</button>
      <Link href="/" className="bouton bouton--second bouton--discret">Accueil</Link>
    </HorsPiste>
  );
}
