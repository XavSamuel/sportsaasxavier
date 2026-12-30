import { connection } from "next/server";
import { BoutonEnvoi } from "@/composants/bouton-envoi";
import { BoutonSynchro } from "@/composants/synchro-coros";
import { lireEtat, type EtatConnexion } from "@/integrations/coros/depot";
import { FUSEAU } from "@/lib/dates";
import { debrancherCoros } from "./actions";

const RETOURS: Record<string, string> = {
  ok: "Montre connectée. La première synchro démarre toute seule.",
  refus: "Tu as refusé l’accès sur la page de COROS. Rien n’a changé.",
  erreur: "La connexion à COROS n’a pas marché. Réessaie dans quelques minutes.",
};

const quand = (iso: string) =>
  new Intl.DateTimeFormat("fr-CA", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: FUSEAU,
  }).format(new Date(iso));

export async function CarteCoros({
  searchParams,
}: {
  searchParams: PageProps<"/reglages">["searchParams"];
}) {
  await connection();
  const { coros } = await searchParams;
  const retour = typeof coros === "string" ? RETOURS[coros] : undefined;

  let etat: EtatConnexion | null;
  try {
    etat = await lireEtat();
  } catch (e) {
    console.error("Carte COROS :", e);
    return <p className="note">La base de données ne répond pas. Vérifie la mise en ligne.</p>;
  }

  return (
    <div className="pile">
      {retour ? <p role="status" className="note">{retour}</p> : null}
      {etat ? <Connectee etat={etat} /> : <AConnecter />}
    </div>
  );
}

function AConnecter() {
  return (
    <>
      <p>
        Connecte ton compte COROS pour récupérer tes séances des 90 derniers jours, puis les
        nouvelles automatiquement.
      </p>
      <form action="/api/coros/connecter" method="post" className="actions">
        <button type="submit" className="bouton">Connecter ma COROS</button>
      </form>
    </>
  );
}

function Connectee({ etat }: { etat: EtatConnexion }) {
  return (
    <>
      <p>
        {etat.derniereSynchro
          ? `Dernière synchro : ${quand(etat.derniereSynchro)}.`
          : "Connectée, pas encore synchronisée."}
      </p>
      {etat.derniereErreur ? (
        <p className="erreur">Dernier essai raté : {etat.derniereErreur}</p>
      ) : null}
      <BoutonSynchro />
      <div className="actions">
        <form action="/api/coros/connecter" method="post">
          <button type="submit" className="bouton bouton--second">Reconnecter</button>
        </form>
        <form action={debrancherCoros}>
          <BoutonEnvoi className="bouton bouton--second bouton--discret">Débrancher</BoutonEnvoi>
        </form>
      </div>
    </>
  );
}
