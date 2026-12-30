import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import type { JourCalendrier } from "@/domaines/plans/calendrier";
import { depotEnvoi, lireEtat } from "@/integrations/coros/depot";
import type { AEnvoyer } from "@/integrations/coros/envoi";
import { aEnvoyer, aEtapeLibre, etatEnvoi, versCoros, type EtatEnvoi } from "@/integrations/coros/seance-coros";
import { JOURS, rangDuJour } from "@/lib/dates";
import { Envoyer } from "./envoyer";

const NOMS: Record<EtatEnvoi, string> = {
  impossible: "Trop loin",
  a_envoyer: "À envoyer",
  envoyee: "Envoyée",
  changee: "Changée",
  deplacee: "Déplacée",
  a_corriger: "À corriger dans COROS",
  a_verifier: "À vérifier",
};

/** Séances à venir de la semaine affichée, et ce que la montre en sait. */
export function CarteMontre({ jours, aujourdhui }: { jours: JourCalendrier[]; aujourdhui: string }) {
  const aVenir = jours.flatMap((j) => j.entrees).flatMap(({ prevue, statut }) =>
    prevue && statut === "prevue" && prevue.date >= aujourdhui ? [prevue] : [],
  );
  const ids = aVenir.filter((p) => versCoros(p)).map((p) => p.id);
  if (ids.length === 0) return null;
  return (
    <Suspense fallback={<div className="attente" role="status" aria-label="Chargement" />}>
      <Contenu ids={ids} autres={aVenir.length > ids.length} aujourdhui={aujourdhui} />
    </Suspense>
  );
}

async function Contenu({ ids, autres, aujourdhui }: { ids: string[]; autres: boolean; aujourdhui: string }) {
  // Jamais gardé en mémoire : l’état de l’envoi doit être celui de la base.
  await connection();
  let connectee: boolean;
  let lignes: AEnvoyer[];
  try {
    [connectee, lignes] = await Promise.all([lireEtat().then(Boolean), depotEnvoi().lire(ids)]);
  } catch (e) {
    console.error("Carte de la montre :", e);
    return <p className="note">L’envoi à ta montre ne s’affiche pas. Réessaie dans un instant.</p>;
  }
  const seances = lignes.map(({ prevue, envoi }) => ({
    id: prevue.id,
    titre: prevue.titre,
    jour: JOURS[rangDuJour(prevue.date)].court,
    etat: etatEnvoi(prevue, envoi, aujourdhui),
    aLaMain: prevue.sport === "trail" && aEtapeLibre(versCoros(prevue)!),
  }));
  const pretes = seances.filter((s) => aEnvoyer(s.etat));
  const aVerifier = seances.filter((s) => s.etat === "a_verifier");

  return (
    <section className="carte carte--pleine">
      <div className="bandeau fond-marine">
        <h2>Sur ta montre</h2>
        <span>{seances.filter((s) => s.etat === "envoyee").length} / {seances.length}</span>
      </div>
      {seances.map((s) => (
        <div key={s.id} className="ligne">
          <span className="etiquette">{s.jour}</span>
          <strong className="ligne-textes">{s.titre}</strong>
          <span className={s.etat === "envoyee" ? "pastille" : "discret"}>{NOMS[s.etat]}</span>
        </div>
      ))}
      <div className="carte-corps ligne--separee">
        {connectee ? (
          <Envoyer ids={pretes.map((s) => s.id)} aVerifier={aVerifier.map((s) => s.id)} />
        ) : (
          <>
            <p>Connecte ta montre pour y envoyer tes séances.</p>
            <Link href="/reglages" className="lien">Ouvrir les réglages</Link>
          </>
        )}
        {autres ? <p className="discret">COROS prend la course, le trail et le vélo seulement.</p> : null}
        {seances.some((s) => s.aLaMain) ? (
          <p className="discret">
            En trail, COROS ne minute pas les étapes : tu passes à la suivante avec le bouton de la montre.
          </p>
        ) : null}
        {seances.some((s) => s.etat === "envoyee") ? (
          <p className="discret">Une séance enlevée d’ici reste sur la montre : enlève-la aussi dans l’app COROS.</p>
        ) : null}
      </div>
    </section>
  );
}
