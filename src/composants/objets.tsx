import type { ReactNode } from "react";

/**
 * Objets de sport vintage du système de design : un par en-tête d'écran.
 * Purement décoratifs, donc cachés aux lecteurs d'écran.
 */
function Objet({
  nom,
  viewBox,
  largeur,
  children,
}: {
  /** Choisit son geste dans mouvement.css. */
  nom: string;
  viewBox: string;
  largeur: number;
  children: ReactNode;
}) {
  return (
    <svg
      aria-hidden="true"
      className={`objet objet--${nom}`}
      viewBox={viewBox}
      width={largeur}
      fill="none"
      stroke="var(--marine)"
      strokeWidth="3"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {children}
    </svg>
  );
}

export function Chrono() {
  return (
    <Objet nom="chrono" viewBox="0 0 80 80" largeur={84}>
      <circle cx="40" cy="46" r="30" fill="var(--papier)"/>
      <circle cx="40" cy="46" r="23" fill="var(--creme)" strokeWidth="2"/>
      <rect x="33" y="6" width="14" height="8" rx="2" fill="var(--orange)"/>
      <path d="M40 14 V16"/>
      <path d="M62 22 L67 17"/>
      <path className="objet-aiguille" d="M40 46 L40 30" stroke="var(--orange)" strokeWidth="3.5"/>
      <path d="M40 46 L51 52"/>
      <circle cx="40" cy="46" r="3" fill="var(--marine)"/>
      <path d="M40 27 V30 M59 46 H56 M40 65 V62 M21 46 H24" strokeWidth="2"/>
    </Objet>
  );
}

export function Espadrille() {
  return (
    <Objet nom="espadrille" viewBox="0 0 100 64" largeur={112}>
      <path d="M8 50 Q10 34 26 32 L40 20 Q46 16 50 22 L56 34 Q76 36 88 46 Q94 52 90 58 H10 Q6 56 8 50 Z" fill="var(--papier)"/>
      <path d="M10 58 H90" strokeWidth="5"/>
      <path d="M38 32 L46 40 M44 27 L52 35" strokeWidth="2"/>
      <path d="M58 40 Q70 42 80 50" stroke="var(--orange)" strokeWidth="5"/>
      <path d="M56 46 Q68 48 76 54" stroke="var(--bleu)" strokeWidth="4"/>
    </Objet>
  );
}

export function Kettlebell() {
  return (
    <Objet nom="kettlebell" viewBox="0 0 80 80" largeur={76}>
      <path d="M18 40 Q14 6 40 6 Q66 6 62 40" stroke="var(--marine)" strokeWidth="9"/>
      <path d="M18 40 Q14 6 40 6 Q66 6 62 40" stroke="var(--bleu)" strokeWidth="3.5"/>
      <circle cx="40" cy="50" r="27" fill="var(--marine)"/>
      <rect x="20" y="72" width="40" height="6" rx="2" fill="var(--marine)"/>
      <text x="40" y="57" textAnchor="middle" fill="var(--moutarde)" stroke="none" fontWeight="800" fontSize="16">16</text>
    </Objet>
  );
}

export function Pomme() {
  return (
    <Objet nom="pomme" viewBox="0 0 80 80" largeur={70}>
      <path d="M40 26 Q26 16 16 26 Q6 38 12 54 Q18 70 30 70 Q36 70 40 66 Q44 70 50 70 Q62 70 68 54 Q74 38 64 26 Q54 16 40 26 Z" fill="var(--orange)"/>
      <path d="M40 26 Q40 16 46 10"/>
      <path d="M44 14 Q56 6 62 14 Q52 20 44 14 Z" fill="var(--moutarde)"/>
    </Objet>
  );
}

export function Bidon() {
  return (
    <Objet nom="bidon" viewBox="0 0 64 80" largeur={54}>
      <rect x="26" y="4" width="12" height="10" rx="2" fill="var(--marine)"/>
      <rect x="20" y="14" width="24" height="8" rx="2" fill="var(--moutarde)"/>
      <path d="M18 22 H46 V70 Q46 76 40 76 H24 Q18 76 18 70 Z" fill="var(--papier)"/>
      <rect x="18" y="36" width="28" height="6" fill="var(--orange)" stroke="none"/>
      <rect x="18" y="44" width="28" height="6" fill="var(--bleu)" stroke="none"/>
      <path d="M18 22 H46 V70 Q46 76 40 76 H24 Q18 76 18 70 Z"/>
    </Objet>
  );
}

export function Chaussette() {
  return (
    <Objet nom="chaussette" viewBox="0 0 96 96" largeur={68}>
      <path d="M30 4 H56 V48 Q56 58 66 62 Q78 66 76 78 Q74 88 60 86 L26 78 Q18 76 20 66 L30 40 Z" fill="var(--papier)"/>
      <rect x="30" y="4" width="26" height="6" fill="var(--orange)" stroke="none"/>
      <rect x="30" y="13" width="26" height="5" fill="var(--moutarde)" stroke="none"/>
      <rect x="30" y="21" width="26" height="5" fill="var(--bleu)" stroke="none"/>
      <path d="M30 4 H56 V48 Q56 58 66 62 Q78 66 76 78 Q74 88 60 86 L26 78 Q18 76 20 66 L30 40 Z"/>
    </Objet>
  );
}

export function Haltere() {
  return (
    <Objet nom="haltere" viewBox="0 0 100 72" largeur={112}>
      <rect x="4" y="22" width="10" height="28" rx="3" fill="var(--bleu)"/>
      <rect x="14" y="16" width="12" height="40" rx="3" fill="var(--orange)"/>
      <rect x="26" y="32" width="48" height="8" rx="2" fill="var(--moutarde)"/>
      <rect x="74" y="16" width="12" height="40" rx="3" fill="var(--orange)"/>
      <rect x="86" y="22" width="10" height="28" rx="3" fill="var(--bleu)"/>
    </Objet>
  );
}
