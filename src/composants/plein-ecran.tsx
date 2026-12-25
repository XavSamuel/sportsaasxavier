"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { IconeCroix } from "./icones";

/** Fonds lisibles : chacun a sa couleur de texte (voir globals.css, .direct--*). */
export type Fond = "orange" | "bleu" | "moutarde" | "marine";
const FONDS: Fond[] = ["orange", "bleu", "moutarde", "marine"];
export const fondNumero = (i: number): Fond => FONDS[i % FONDS.length];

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
  fond,
  nom,
  etiquette,
  temps,
  unite,
  detail,
  prochain,
  children,
  onQuitter,
}: {
  fond: Fond;
  nom: string;
  etiquette: string;
  temps: string;
  unite?: string;
  detail?: ReactNode;
  prochain: string;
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

  return (
    <dialog
      ref={dialogue}
      className={`direct direct--${fond}`}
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
        <p className="direct-etiquette">{etiquette || "\u00a0"}</p>
        <h2 className="direct-nom" style={lettres(nom)} aria-live="polite">{nom}</h2>
        <p className="direct-temps" style={lettres(temps)}>
          {temps}
          {unite ? <small>{unite}</small> : null}
        </p>
        <div className="direct-detail">{detail}</div>
      </div>
      <p className="direct-prochain">{prochain}</p>
      <div className="direct-actions">{children}</div>
    </dialog>
  );
}
