"use client";

import { useState, useTransition } from "react";
import { Segments } from "@/composants/controles";
import { RESSENTIS, type Ressenti } from "@/domaines/sante/ressenti";
import { SANS_RESEAU, siPanne } from "@/lib/reseau";
import { enregistrerRessenti } from "./actions";

/** Enregistré dès qu'on touche une réponse. `depart` : celle déjà donnée aujourd'hui. */
export function CarteRessenti({ depart }: { depart: Ressenti | null }) {
  const [choix, setChoix] = useState(depart);
  const [etat, setEtat] = useState<{ note?: boolean; erreur?: string }>({ note: depart !== null });
  const [enCours, lancer] = useTransition();

  function envoyer(ressenti: Ressenti) {
    setChoix(ressenti);
    setEtat({});
    lancer(async () => {
      const { erreur } = await siPanne(enregistrerRessenti(ressenti), { erreur: SANS_RESEAU });
      setEtat(erreur ? { erreur } : { note: true });
    });
  }

  return (
    <section className="carte">
      <Segments<Ressenti>
        legende="Comment tu te sens ?"
        valeur={choix}
        onChange={envoyer}
        options={[...RESSENTIS]}
      />
      {etat.erreur && choix ? (
        <>
          <p role="alert" className="erreur">{etat.erreur}</p>
          <div className="actions">
            <button type="button" className="bouton bouton--second" onClick={() => envoyer(choix)}>Réessayer</button>
          </div>
        </>
      ) : null}
      <p role="status" className="discret">
        {enCours ? "Enregistrement…" : etat.note ? "Noté pour aujourd’hui." : null}
      </p>
    </section>
  );
}
