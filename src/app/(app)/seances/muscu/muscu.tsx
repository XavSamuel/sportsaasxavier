"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Attente } from "@/composants/base";
import { Chrono } from "@/composants/objets";
import type { SeanceMuscu } from "@/domaines/entrainements/muscu";
import {
  seriesFaites, tic, valider, versEnvoi, type MuscuEnCours,
} from "@/domaines/entrainements/muscu-en-cours";
import { minutesSecondes } from "@/lib/formats";
import { bipChange, bipCompte, preparerSon } from "@/lib/sons";
import { enregistrerMuscu } from "../actions";
import { muscuEnCours } from "../en-cours";
import { ListeExercices, NomSeance, TotalSeance } from "./liste";
import { MuscuPleinEcran } from "./plein-ecran";

export function Muscu({ historique }: { historique: SeanceMuscu[] }) {
  const enCours = muscuEnCours.useValeur();
  if (enCours === undefined) return <Attente />;
  if (enCours === null) return <SeanceLibre />;
  return <EnCours seance={enCours} historique={historique} />;
}

/** Sans rien de prévu : on ajoute ses exercices au fur et à mesure. */
function SeanceLibre() {
  function commencer() {
    preparerSon();
    const maintenant = Date.now();
    muscuEnCours.ecrire({
      cle: crypto.randomUUID(), titre: "", debut: maintenant, derniereSerie: maintenant,
      reposS: 90, reposFin: null, effortFin: null, pleinEcran: false, exercices: [],
    });
  }
  return (
    <div className="ecran-corps ecran-corps--etroit">
      <section className="carte">
        <h2>Séance libre</h2>
        <p>Tu ajoutes tes exercices en t’entraînant.</p>
        <button type="button" className="bouton" onClick={commencer}>Commencer</button>
      </section>
      <Link href="/seances" className="lien">Voir mes séances prêtes</Link>
    </div>
  );
}

/** L'heure qui passe, et les minuteries qui avancent avec elle. */
function useMinuteries(): number {
  const [heure, setHeure] = useState(() => Date.now());
  useEffect(() => {
    let avant = 0;
    const battre = () => {
      const maintenant = Date.now();
      setHeure(maintenant);
      const s = muscuEnCours.lire();
      const fin = s?.effortFin ?? s?.reposFin;
      if (!s || !fin) return;
      const reste = Math.ceil((fin - maintenant) / 1000);
      if (reste !== avant && reste >= 1 && reste <= 3) bipCompte();
      if (reste <= 0 && avant > 0) bipChange();
      avant = reste;
      muscuEnCours.modifier((m) => tic(m, maintenant));
    };
    const minuterie = setInterval(battre, 200);
    return () => clearInterval(minuterie);
  }, []);
  return heure;
}

function EnCours({ seance, historique }: { seance: MuscuEnCours; historique: SeanceMuscu[] }) {
  const heure = useMinuteries();
  const routeur = useRouter();
  const [envoi, demarrerEnvoi] = useTransition();
  const [erreur, setErreur] = useState<string>();
  const [abandon, setAbandon] = useState(false);
  const faites = seriesFaites(seance.exercices);
  const restantS = seance.reposFin ? Math.max(0, Math.ceil((seance.reposFin - heure) / 1000)) : 0;

  function terminer() {
    setErreur(undefined);
    demarrerEnvoi(async () => {
      try {
        const resultat = await enregistrerMuscu(versEnvoi(seance, Date.now()), null);
        if ("erreur" in resultat) return setErreur(resultat.erreur);
        muscuEnCours.ecrire(null);
        routeur.replace(`/seances/${resultat.seance}`);
      } catch {
        setErreur("Pas de réseau. Ta séance est gardée ici, réessaie plus tard.");
      }
    });
  }

  if (seance.pleinEcran) {
    return (
      <MuscuPleinEcran seance={seance} heure={heure} envoi={envoi} erreur={erreur} onTerminer={terminer} />
    );
  }

  return (
    <div className="ecran-corps ecran-corps--etroit">
      <section className={`carte carte--ligne repos ${restantS > 0 ? "moment--recup" : "carte--marine"}`} aria-label="Récup">
        <Chrono />
        <div className="chiffre-bloc">
          <span className="etiquette">Récup</span>
          <span className="chiffre chiffre--l" role="timer">
            {restantS > 0 ? minutesSecondes(restantS) : faites.length > 0 ? "Go !" : "Prêt"}
          </span>
        </div>
        <button
          type="button"
          className="bouton-repos"
          onClick={() =>
            muscuEnCours.modifier((s) => ({ ...s, reposFin: Math.max(s.reposFin ?? 0, Date.now()) + 30_000 }))
          }
        >
          +30 s
        </button>
      </section>
      {seance.exercices.length > 0 ? (
        <button
          type="button"
          className="bouton bouton--second"
          onClick={() => {
            preparerSon();
            muscuEnCours.modifier((s) => ({ ...s, pleinEcran: true }));
          }}
        >
          Plein écran
        </button>
      ) : null}

      <ListeExercices
        exercices={seance.exercices}
        historique={historique}
        onChange={(changer) => muscuEnCours.modifier((s) => ({ ...s, exercices: changer(s.exercices) }))}
        onValider={(exercice, serie, valeurs) =>
          muscuEnCours.modifier((s) => valider(s, { exercice, serie }, Date.now(), valeurs))
        }
      />
      <NomSeance titre={seance.titre} onChange={(titre) => muscuEnCours.modifier((s) => ({ ...s, titre }))} />
      <TotalSeance exercices={faites} />

      {erreur ? <p role="alert" className="erreur">{erreur}</p> : null}
      <div className="actions">
        <button type="button" className="bouton" disabled={envoi || faites.length === 0} aria-busy={envoi} onClick={terminer}>
          {envoi ? "Enregistrement…" : "Terminer la séance"}
        </button>
      </div>
      {abandon ? (
        <div className="carte">
          <p role="status"><strong>Jeter cette séance ? Rien ne sera enregistré.</strong></p>
          <div className="actions">
            <button type="button" className="bouton" onClick={() => muscuEnCours.ecrire(null)}>Oui, jeter</button>
            <button type="button" className="bouton bouton--second bouton--discret" onClick={() => setAbandon(false)}>
              Garder
            </button>
          </div>
        </div>
      ) : (
        <button type="button" className="bouton bouton--fantome" onClick={() => setAbandon(true)}>
          Abandonner
        </button>
      )}
    </div>
  );
}
