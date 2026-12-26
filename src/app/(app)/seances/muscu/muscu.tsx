"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Attente } from "@/composants/base";
import { Segments } from "@/composants/controles";
import { Chrono } from "@/composants/objets";
import { resumerSeries, type Exercice, type SeanceMuscu } from "@/domaines/entrainements/muscu";
import {
  seriesFaites, tic, valider, versEnvoi, type MuscuEnCours,
} from "@/domaines/entrainements/muscu-en-cours";
import { minutesSecondes } from "@/lib/formats";
import { bipChange, bipCompte, preparerSon } from "@/lib/sons";
import { enregistrerMuscu } from "../actions";
import { muscuEnCours } from "../en-cours";
import { ListeExercices, NomSeance, TotalSeance } from "./liste";
import { MuscuPleinEcran } from "./plein-ecran";

export type Programme = {
  id: string;
  titre: string;
  quand: string;
  /** Texte prévu au calendrier, montré si aucun exercice n'y est lisible. */
  details: string;
  exercices: Exercice[];
};

const REPOS = [30, 60, 90, 120, 180] as const;
const LIBRE = "libre";

export function Muscu({
  programmes,
  historique,
  panne,
}: {
  programmes: Programme[];
  historique: SeanceMuscu[];
  panne: boolean;
}) {
  const enCours = muscuEnCours.useValeur();
  if (enCours === undefined) return <Attente />;
  if (enCours === null) return <Depart programmes={programmes} panne={panne} />;
  return <EnCours seance={enCours} historique={historique} />;
}

function Depart({ programmes, panne }: { programmes: Programme[]; panne: boolean }) {
  const [choix, setChoix] = useState(programmes[0]?.id ?? LIBRE);
  const [repos, setRepos] = useState("90");
  const programme = programmes.find((p) => p.id === choix);
  const exercices = programme?.exercices ?? [];

  function commencer(pleinEcran: boolean) {
    preparerSon();
    const maintenant = Date.now();
    muscuEnCours.ecrire({
      cle: crypto.randomUUID(),
      titre: programme?.titre ?? "",
      debut: maintenant,
      derniereSerie: maintenant,
      reposS: Number(repos),
      reposFin: null,
      effortFin: null,
      pleinEcran,
      exercices,
    });
  }

  return (
    <div className="ecran-corps ecran-corps--etroit">
      {panne ? <p className="note">La base de données ne répond pas. Tu peux quand même commencer.</p> : null}
      <fieldset className="champ">
        <legend className="titre-section">Quelle séance ?</legend>
        {[...programmes, { id: LIBRE, titre: "Séance libre", quand: "Tu ajoutes tes exercices", details: "", exercices: [] }].map((p) => (
          <label key={p.id} className="type-course">
            <input
              type="radio"
              className="lecteur-ecran"
              name="programme"
              checked={choix === p.id}
              onChange={() => setChoix(p.id)}
            />
            <span>
              {p.quand}
              <strong>{p.titre}</strong>
              {p.exercices.length > 0
                ? p.exercices.map((e) => `${e.nom} ${resumerSeries(e)}`).join(" · ")
                : p.details}
            </span>
          </label>
        ))}
      </fieldset>
      <Segments
        legende="Récup entre les séries"
        options={REPOS.map((s) => ({ valeur: String(s), nom: minutesSecondes(s) }))}
        valeur={repos}
        onChange={setRepos}
      />
      <div className="actions">
        {exercices.length > 0 ? (
          <>
            <button type="button" className="bouton" onClick={() => commencer(true)}>Plein écran</button>
            <button type="button" className="bouton bouton--second" onClick={() => commencer(false)}>En liste</button>
          </>
        ) : (
          <button type="button" className="bouton" onClick={() => commencer(false)}>Commencer</button>
        )}
      </div>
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
        <button type="button" className="bouton" disabled={envoi || faites.length === 0} onClick={terminer}>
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
