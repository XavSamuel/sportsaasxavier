"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { Rayures } from "./base";
import { IconeCroix } from "./icones";

/**
 * La couleur dit dans quel moment on est (voir systeme-retro.md). Le bleu est
 * réservé à la récup. Les classes sont dans globals.css.
 */
export type Moment = "echauffement" | "effort" | "effort-2" | "recup" | "fin";

/** Deux tons chauds en alternance : le fond change quand l'exercice change. */
export const momentExercice = (i: number): Moment => (i % 2 === 0 ? "effort" : "effort-2");

/** Garde l'écran allumé tant que la vue est ouverte, si l'appareil le permet. */
function useEcranAllume() {
  useEffect(() => {
    let verrou: WakeLockSentinel | null = null;
    let ferme = false;
    async function allumer() {
      if (document.visibilityState !== "visible" || !("wakeLock" in navigator)) return;
      try {
        const obtenu = await navigator.wakeLock.request("screen");
        if (ferme) await obtenu.release();
        else verrou = obtenu;
      } catch {
        // Refusé (pile faible, par exemple) : les minuteries restent justes.
      }
    }
    void allumer();
    // Le téléphone reprend le verrou chaque fois qu'on quitte l'app.
    document.addEventListener("visibilitychange", allumer);
    return () => {
      ferme = true;
      document.removeEventListener("visibilitychange", allumer);
      void verrou?.release();
    };
  }, []);
}

/** Entraînement en plein écran : un nom, un temps, ce qui vient. Rien d'autre. */
export function PleinEcran({
  moment,
  nom,
  etiquette,
  temps,
  unite,
  detail,
  prochain,
  fete = false,
  children,
  onQuitter,
}: {
  moment: Moment;
  nom: string;
  etiquette: string;
  temps: string;
  unite?: string;
  detail?: ReactNode;
  prochain: string;
  /** Séance finie : les rayures passent et le nom arrive comme un tampon. */
  fete?: boolean;
  /** Boutons du bas. */
  children: ReactNode;
  onQuitter: () => void;
}) {
  const dialogue = useRef<HTMLDialogElement>(null);
  useEcranAllume();
  useEffect(() => {
    const d = dialogue.current;
    d?.showModal();
    return () => d?.close();
  }, []);

  // Un long mot ou une longue durée rapetisse au lieu d'être coupé.
  const lettres = (texte: string) =>
    ({ "--lettres": Math.max(...texte.split(/[\s-]/).map((mot) => mot.length)) }) as CSSProperties;

  const compte = /^0:0[1-3]$/.test(temps);

  return (
    <dialog
      ref={dialogue}
      className={`direct moment--${moment}`}
      aria-label="Entraînement en cours"
      onCancel={(e) => {
        e.preventDefault();
        onQuitter();
      }}
    >
      <button type="button" className="direct-quitter" aria-label="Quitter le plein écran" onClick={onQuitter}>
        <IconeCroix taille={22} />
      </button>
      <div className="direct-centre">
        {fete ? <div className="direct-ruban"><Rayures /></div> : null}
        <p className="direct-etiquette">{etiquette || "\u00a0"}</p>
        <h2 className="direct-nom" style={lettres(nom)} aria-live="polite">
          <span key={`${moment} ${nom}`}>{nom}</span>
        </h2>
        <p className="direct-temps" style={lettres(temps)}>
          {/* Les trois dernières secondes battent avec le bip. */}
          <span key={compte ? temps : "temps"} className={compte ? "direct-battement" : undefined}>{temps}</span>
          {unite ? <small>{unite}</small> : null}
        </p>
        <div className="direct-detail">{detail}</div>
      </div>
      <p className="direct-prochain">{prochain}</p>
      <div className="direct-actions">{children}</div>
    </dialog>
  );
}
