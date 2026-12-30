"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Attente } from "@/composants/base";
import { Segments } from "@/composants/controles";
import { IconeCoche, IconeMoins, IconePlus } from "@/composants/icones";
import { PleinEcran, type Moment } from "@/composants/plein-ecran";
import {
  avancer, basculerPause, etapes, passer, resumerIntervalles, secondesAffichees,
  type Etape, type ReglagesIntervalles, type SportIntervalles,
} from "@/domaines/entrainements/intervalles";
import { heuresMinutes, minutesSecondes } from "@/lib/formats";
import { bipChange, bipCompte, preparerSon } from "@/lib/sons";
import { enregistrerIntervalles } from "../actions";
import { intervallesEnCours, type IntervallesEnCours } from "../en-cours";

export type Depart = {
  /** Vient du calendrier d'aujourd'hui. */
  prevu: boolean;
  sport: SportIntervalles;
  titre: string;
  details: string;
  reglages: ReglagesIntervalles;
};

/** Une couleur par sorte d'étape : elle change donc à chaque passage. */
const MOMENTS: Record<Etape["genre"], Moment> = {
  echauffement: "echauffement", effort: "effort", recup: "recup", retour: "fin",
};

export function Intervalles({ depart }: { depart: Depart }) {
  const enCours = intervallesEnCours.useValeur();
  if (enCours === undefined) return <Attente />;
  if (enCours === null) return <Reglages depart={depart} />;
  return <EnCours seance={enCours} />;
}

function Reglages({ depart }: { depart: Depart }) {
  const [sport, setSport] = useState(depart.sport);
  const [r, setR] = useState(depart.reglages);
  const liste = etapes(r);
  const total = liste.reduce((t, e) => t + (e.dureeS ?? 0), 0);

  function commencer(pleinEcran: boolean) {
    preparerSon();
    const debut = Date.now();
    intervallesEnCours.ecrire({
      cle: crypto.randomUUID(),
      sport,
      titre: depart.titre,
      debut,
      reglages: r,
      avancement: { etape: 0, depuis: debut, pauseA: null, ecouleMs: 0 },
      pleinEcran,
    });
  }

  const reglage = (cle: "echauffementS" | "effortS" | "recupS" | "retourS", nom: string, moment: Moment, min: number, max: number) => (
    <Pas
      nom={nom}
      moment={moment}
      valeur={r[cle] > 0 ? minutesSecondes(r[cle]) : "Aucun"}
      onChange={(sens) => {
        // Pas de 15 s pour les courtes durées, d'une minute pour les longues.
        const pas = r[cle] + Math.min(0, sens) < 180 ? 15 : 60;
        setR({ ...r, [cle]: Math.min(max, Math.max(min, r[cle] + sens * pas)) });
      }}
    />
  );

  return (
    <div className="ecran-corps ecran-corps--etroit">
      {depart.prevu ? (
        <section className="carte">
          <p className="etiquette">Prévue aujourd’hui</p>
          <h2>{depart.titre}</h2>
          <p>{depart.details}</p>
        </section>
      ) : (
        <Segments
          legende="Sport"
          options={[{ valeur: "course", nom: "Course" }, { valeur: "trail", nom: "Trail" }, { valeur: "velo", nom: "Vélo" }]}
          valeur={sport}
          onChange={setSport}
        />
      )}
      <section className="carte carte--pleine">
        {reglage("echauffementS", "Échauffement", "echauffement", 0, 3600)}
        <Pas nom="Répétitions" valeur={`${r.fois} ×`} onChange={(sens) => setR({ ...r, fois: Math.min(40, Math.max(1, r.fois + sens)) })} />
        {r.effortDistance ? (
          <div className="ligne">
            <span className="question ligne-textes">Effort</span>
            <span className="chiffre chiffre--s">{r.effortDistance}</span>
          </div>
        ) : (
          reglage("effortS", "Effort", "effort", 15, 3600)
        )}
        {reglage("recupS", "Récup", "recup", 0, 1800)}
        {reglage("retourS", "Retour au calme", "fin", 0, 3600)}
        <div className="ligne">
          <span className="question ligne-textes">{r.effortDistance ? "Total sans les efforts" : "Total"}</span>
          <span className="chiffre chiffre--s">{heuresMinutes(total)}</span>
        </div>
      </section>
      <div className="actions">
        <button type="button" className="bouton" onClick={() => commencer(true)}>Plein écran</button>
        <button type="button" className="bouton bouton--second" onClick={() => commencer(false)}>En liste</button>
      </div>
    </div>
  );
}

function Pas({ nom, moment, valeur, onChange }: { nom: string; moment?: Moment; valeur: string; onChange: (sens: 1 | -1) => void }) {
  return (
    <div className="ligne">
      {moment ? <span aria-hidden="true" className={`puce moment--${moment}`} /> : null}
      <span className="question ligne-textes">{nom}</span>
      <button type="button" className="bouton-carre" aria-label={`${nom} : moins`} onClick={() => onChange(-1)}><IconeMoins /></button>
      <output className="chiffre chiffre--s pas-valeur" aria-label={nom}>{valeur}</output>
      <button type="button" className="bouton-carre" aria-label={`${nom} : plus`} onClick={() => onChange(1)}><IconePlus /></button>
    </div>
  );
}

/** L'heure qui passe ; les étapes finies s'enchaînent toutes seules. */
function useDeroule(liste: Etape[]): number {
  const [heure, setHeure] = useState(() => Date.now());
  useEffect(() => {
    let avant = 0;
    const battre = () => {
      const maintenant = Date.now();
      setHeure(maintenant);
      const s = intervallesEnCours.lire();
      if (!s) return;
      const avancement = avancer(s.avancement, liste, maintenant);
      if (avancement !== s.avancement) {
        bipChange();
        intervallesEnCours.ecrire({ ...s, avancement });
      }
      const etape = liste[avancement.etape];
      if (!etape?.dureeS || avancement.pauseA !== null) return;
      const reste = secondesAffichees(avancement, etape, maintenant);
      if (reste !== avant && reste >= 1 && reste <= 3) bipCompte();
      avant = reste;
    };
    const minuterie = setInterval(battre, 200);
    return () => clearInterval(minuterie);
  }, [liste]);
  return heure;
}

const pauser = () => {
  preparerSon();
  intervallesEnCours.modifier((s) => ({ ...s, avancement: basculerPause(s.avancement, Date.now()) }));
};
const passerEtape = () => {
  preparerSon();
  bipChange();
  intervallesEnCours.modifier((s) => ({ ...s, avancement: passer(s.avancement, Date.now()) }));
};
const montrer = (pleinEcran: boolean) => intervallesEnCours.modifier((s) => ({ ...s, pleinEcran }));

const annoncer = (e: Etape | undefined) =>
  e ? `Prochain : ${e.nom}${e.dureeS ? ` ${minutesSecondes(e.dureeS)}` : ""}` : "Dernière étape";

function EnCours({ seance }: { seance: IntervallesEnCours }) {
  const [liste] = useState(() => etapes(seance.reglages));
  const heure = useDeroule(liste);
  const routeur = useRouter();
  const [envoi, demarrerEnvoi] = useTransition();
  const [erreur, setErreur] = useState<string>();
  const [arret, setArret] = useState(false);
  const { avancement: a } = seance;
  const etape = liste[a.etape];
  const enPause = a.pauseA !== null;
  const temps = etape ? minutesSecondes(secondesAffichees(a, etape, heure)) : heuresMinutes(a.ecouleMs / 1000);

  function enregistrer() {
    setErreur(undefined);
    const enCoursMs = etape ? (a.pauseA ?? Date.now()) - a.depuis : 0;
    demarrerEnvoi(async () => {
      try {
        const resultat = await enregistrerIntervalles({
          cle: seance.cle,
          sport: seance.sport,
          titre: seance.titre,
          debut: new Date(seance.debut).toISOString(),
          dureeS: Math.min(6 * 3600, Math.max(1, Math.round((a.ecouleMs + enCoursMs) / 1000))),
          resume: resumerFait(seance, liste),
        });
        if ("erreur" in resultat) return setErreur(resultat.erreur);
        intervallesEnCours.ecrire(null);
        routeur.replace(`/seances/${resultat.seance}`);
      } catch {
        setErreur("Pas de réseau. Ta séance est gardée ici, réessaie plus tard.");
      }
    });
  }

  if (seance.pleinEcran) {
    if (!etape) {
      return (
        <PleinEcran
          moment="fin"
          etiquette=""
          nom="Bravo !"
          fete
          temps={temps}
          detail={erreur ? <span role="alert">{erreur}</span> : null}
          prochain=""
          onQuitter={() => montrer(false)}
        >
          <button type="button" className="direct-bouton" disabled={envoi} onClick={enregistrer}>
            {envoi ? "Un instant…" : "Enregistrer"}
          </button>
        </PleinEcran>
      );
    }
    return (
      <PleinEcran
        moment={MOMENTS[etape.genre]}
        etiquette={enPause ? "En pause" : etape.rang}
        nom={etape.nom}
        temps={temps}
        prochain={annoncer(liste[a.etape + 1])}
        onQuitter={() => montrer(false)}
      >
        <button type="button" className="direct-bouton direct-bouton--discret" onClick={pauser}>
          {enPause ? "Reprendre" : "Pause"}
        </button>
        <button type="button" className={etape.dureeS ? "direct-bouton direct-bouton--discret" : "direct-bouton"} onClick={passerEtape}>
          {etape.dureeS ? "Passer" : "Suivant"}
        </button>
      </PleinEcran>
    );
  }

  return (
    <div className="ecran-corps ecran-corps--etroit">
      <section className={`carte repos moment--${etape ? MOMENTS[etape.genre] : "fin"}`} aria-label="Étape en cours">
        <div className="rangee">
          <div className="chiffre-bloc">
            <span className="etiquette">{etape ? [etape.nom, etape.rang].filter(Boolean).join(" · ") : "Terminé"}</span>
            <span className="chiffre chiffre--l" role="timer">{temps}</span>
          </div>
          {etape ? (
            <div className="actions">
              <button type="button" className="bouton-repos" onClick={pauser}>{enPause ? "Reprendre" : "Pause"}</button>
              <button type="button" className="bouton-repos" onClick={passerEtape}>{etape.dureeS ? "Passer" : "Suivant"}</button>
            </div>
          ) : null}
        </div>
      </section>
      {etape ? (
        <button
          type="button"
          className="bouton bouton--second"
          onClick={() => {
            preparerSon();
            montrer(true);
          }}
        >
          Plein écran
        </button>
      ) : null}
      <ol className="carte carte--pleine deroule">
        {liste.map((e, i) => (
          <li key={i} className={i === a.etape ? "ligne deroule--actif" : "ligne"} aria-current={i === a.etape ? "step" : undefined}>
            <span aria-hidden="true" className={`puce moment--${MOMENTS[e.genre]}`} />
            <span className="ligne-textes">{e.nom}</span>
            {i < a.etape ? <span role="img" aria-label="Fait"><IconeCoche /></span> : null}
            <span className="discret">{e.rang}</span>
            <strong>{e.dureeS ? minutesSecondes(e.dureeS) : "Libre"}</strong>
          </li>
        ))}
      </ol>

      {erreur ? <p role="alert" className="erreur">{erreur}</p> : null}
      <div className="actions">
        <button type="button" className="bouton" disabled={envoi} onClick={enregistrer}>
          {envoi ? "Enregistrement…" : etape ? "Arrêter et enregistrer" : "Enregistrer"}
        </button>
      </div>
      {arret ? (
        <div className="carte">
          <p role="status"><strong>Jeter cette séance ? Rien ne sera enregistré.</strong></p>
          <div className="actions">
            <button type="button" className="bouton" onClick={() => intervallesEnCours.ecrire(null)}>Oui, jeter</button>
            <button type="button" className="bouton bouton--second bouton--discret" onClick={() => setArret(false)}>Garder</button>
          </div>
        </div>
      ) : (
        <button type="button" className="bouton bouton--fantome" onClick={() => setArret(true)}>Abandonner</button>
      )}
    </div>
  );
}

/** Une séance arrêtée en route dit combien d'efforts ont été finis. */
function resumerFait({ reglages, avancement }: IntervallesEnCours, liste: Etape[]): string {
  const faits = liste.slice(0, avancement.etape).filter((e) => e.genre === "effort").length;
  const resume = resumerIntervalles(reglages);
  return faits < reglages.fois ? `${faits} sur ${resume}` : resume;
}
