"use client";

let contexte: AudioContext | null = null;

/** À appeler pendant un toucher : l'iPhone refuse le son sans geste. */
export function preparerSon(): void {
  try {
    // « ambient » : se mêle à la musique au lieu de la couper.
    const session = (navigator as { audioSession?: { type: string } }).audioSession;
    if (session) session.type = "ambient";
    contexte ??= new AudioContext();
    if (contexte.state !== "running") void contexte.resume();
  } catch {
    // Pas de son sur cet appareil.
  }
}

function bip(frequence: number, dureeS: number): void {
  if (contexte?.state !== "running") return;
  const debut = contexte.currentTime;
  const son = contexte.createOscillator();
  const volume = contexte.createGain();
  son.frequency.value = frequence;
  volume.gain.setValueAtTime(0.4, debut);
  volume.gain.exponentialRampToValueAtTime(0.001, debut + dureeS);
  son.connect(volume).connect(contexte.destination);
  son.start(debut);
  son.stop(debut + dureeS);
}

/** Trois, deux, un. */
export const bipCompte = () => bip(660, 0.15);
/** On change d'étape. */
export const bipChange = () => bip(990, 0.6);
