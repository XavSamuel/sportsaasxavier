"use client";

import { useState } from "react";
import { Segments } from "@/composants/controles";

type Niveau = "creve" | "correct" | "bien" | "en_feu";

export function Ressenti() {
  const [niveau, setNiveau] = useState<Niveau | null>(null);
  return (
    <section className="carte">
      <Segments<Niveau>
        legende="Comment tu te sens ?"
        valeur={niveau}
        onChange={setNiveau}
        options={[
          { valeur: "creve", nom: "Crevé" },
          { valeur: "correct", nom: "Correct" },
          { valeur: "bien", nom: "Bien" },
          { valeur: "en_feu", nom: "En feu" },
        ]}
      />
      {niveau ? <p className="discret">Pas encore enregistré : ça arrive bientôt.</p> : null}
    </section>
  );
}
