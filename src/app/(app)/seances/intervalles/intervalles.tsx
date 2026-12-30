"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Attente } from "@/composants/base";
import { IconeCoche } from "@/composants/icones";
import { MOMENTS } from "@/composants/moments";
import { PleinEcran } from "@/composants/plein-ecran";
import {
  avancer, basculerPause, etapes, passer, resumerIntervalles, secondesAffichees,
  type Etape,
} from "@/domaines/entrainements/intervalles";
import { heuresMinutes, minutesSecondes } from "@/lib/formats";
import { bipChange, bipCompte, preparerSon } from "@/lib/sons";
import { enregistrerIntervalles } from "../actions";
import { intervallesEnCours, type IntervallesEnCours } from "../en-cours";

export function Intervalles() {
  const enCours = intervallesEnCours.useValeur();
  if (enCours === undefined) return <Attente />;
  if (enCours !== null) return <EnCours seance={enCours} />;
  return (
    <div className="ecran-corps ecran-corps--etroit">
      <section className="carte">
        <h2>Rien en cours</h2>
        <p>Bâtis tes intervalles, puis pars au moment voulu.</p>
        <Link href="/plan/seance/nouvelle?genre=intervalles" className="bouton">Bâtir des intervalles</Link>
      </section>
      <Link href="/seances" className="lien">Voir mes séances prêtes</Link>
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
          prevue: seance.prevue,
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
          <button type="button" className="direct-bouton" disabled={envoi} aria-busy={envoi} onClick={enregistrer}>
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
        <button type="button" className="bouton" disabled={envoi} aria-busy={envoi} onClick={enregistrer}>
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
