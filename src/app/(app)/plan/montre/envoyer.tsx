"use client";

import { useActionState } from "react";
import type { ResultatEnvoi } from "@/integrations/coros/connexion";
import { dateCourte } from "@/lib/dates";
import { envoyerSemaine } from "./actions";

const seances = (n: number) => `${n} séance${n > 1 ? "s" : ""}`;

export function Envoyer({ ids, aVerifier }: { ids: string[]; aVerifier: string[] }) {
  const [resultat, envoyer, enCours] = useActionState(envoyerSemaine, null);
  return (
    <>
      {ids.length > 0 ? (
        <form action={envoyer}>
          <Champs ids={ids} />
          <button type="submit" className="bouton" disabled={enCours} aria-busy={enCours}>
            {enCours ? "Envoi en cours…" : `Envoyer ${seances(ids.length)}`}
          </button>
        </form>
      ) : null}
      {aVerifier.length > 0 ? (
        <form action={envoyer} className="pile">
          <Champs ids={aVerifier} />
          <p>
            COROS n’a pas confirmé {seances(aVerifier.length)}. Regarde dans le calendrier de l’app COROS.
          </p>
          <div className="actions">
            <button type="submit" name="geste" value="confirmer" className="bouton bouton--second" disabled={enCours} aria-busy={enCours}>
              Elle y est
            </button>
            <button type="submit" name="geste" value="renvoyer" className="bouton bouton--second" disabled={enCours} aria-busy={enCours}>
              Elle n’y est pas, renvoyer
            </button>
          </div>
        </form>
      ) : null}
      {resultat && !enCours ? <Bilan resultat={resultat} /> : null}
    </>
  );
}

const Champs = ({ ids }: { ids: string[] }) =>
  ids.map((id) => <input key={id} type="hidden" name="seance" value={id} />);

function Bilan({ resultat }: { resultat: ResultatEnvoi }) {
  if (resultat.etat !== "ok") {
    if (resultat.etat === "en_cours") {
      return <p role="status" className="note">Une synchro est en cours. Réessaie dans une minute.</p>;
    }
    return (
      <p role="alert" className="erreur">
        {"message" in resultat ? resultat.message : "La montre n’est pas connectée."}
      </p>
    );
  }
  const { envoyees, aEnlever, problemes } = resultat;
  return (
    <>
      {envoyees > 0 ? (
        <p role="status" className="note">
          {seances(envoyees)} au calendrier COROS. Ouvre l’app COROS près de ta montre pour la mettre à jour.
        </p>
      ) : null}
      {aEnlever.map((s, i) => (
        <p key={i} className="note">
          Enlève l’ancienne copie de « {s.titre} » du {dateCourte(s.date)} dans l’app COROS.
        </p>
      ))}
      {problemes.map((p, i) => (
        <p key={i} role="alert" className="erreur">{p.titre} : {p.message}</p>
      ))}
    </>
  );
}
