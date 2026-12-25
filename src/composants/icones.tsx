import type { ReactNode } from "react";

function Icone({
  taille = 22,
  trait = 2,
  children,
}: {
  taille?: number;
  trait?: number;
  children: ReactNode;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={taille}
      height={taille}
      fill="none"
      stroke="currentColor"
      strokeWidth={trait}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

export const IconeAccueil = () => (
  <Icone><path d="M4 11 L12 4 L20 11 V20 H4 Z" /></Icone>
);
export const IconeSeances = () => (
  <Icone><path d="M3 12 H7 L10 5 L14 19 L17 12 H21" /></Icone>
);
export const IconePlan = () => (
  <Icone>
    <rect x="4" y="5" width="16" height="15" rx="2" />
    <path d="M4 10 H20 M9 3 V7 M15 3 V7" />
  </Icone>
);
export const IconeNutrition = () => (
  <Icone><path d="M7 3 V21 M4 3 V8 Q4 11 7 11 Q10 11 10 8 V3 M17 21 V3 Q14 6 14 12 H17" /></Icone>
);
export const IconeSante = () => (
  <Icone><path d="M12 20 Q3 13 4 8 Q5 4 9 4 Q11 4 12 7 Q13 4 15 4 Q19 4 20 8 Q21 13 12 20 Z" /></Icone>
);
export const IconeAlerte = () => (
  <Icone taille={14} trait={3.5}><path d="M12 4 V13 M12 19.5 V20" /></Icone>
);

export const IconeCoche = ({ taille = 16 }: { taille?: number }) => (
  <Icone taille={taille} trait={4}><path d="M5 13 L10 18 L19 7" /></Icone>
);
export const IconeCroix = ({ taille = 16 }: { taille?: number }) => (
  <Icone taille={taille} trait={4}><path d="M6 6 L18 18 M18 6 L6 18" /></Icone>
);
export const IconePlus = () => (
  <Icone taille={20} trait={3.5}><path d="M12 5 V19 M5 12 H19" /></Icone>
);
export const IconeMoins = () => (
  <Icone taille={20} trait={3.5}><path d="M5 12 H19" /></Icone>
);
export const IconeLoupe = () => (
  <Icone taille={20} trait={2.5}>
    <circle cx="10" cy="10" r="6" />
    <path d="M15 15 L20 20" />
  </Icone>
);
export const IconeCodeBarres = () => (
  <Icone taille={26}>
    <path d="M3 7 V4 H6 M18 4 H21 V7 M21 17 V20 H18 M6 20 H3 V17 M7 8 V16 M10 8 V16 M13 8 V16 M16 8 V16" />
  </Icone>
);
export const IconeReglages = () => (
  <Icone>
    <path d="M4 7 H20 M4 17 H20" />
    <circle cx="9" cy="7" r="2.5" fill="var(--marine)" />
    <circle cx="15" cy="17" r="2.5" fill="var(--marine)" />
  </Icone>
);
export const IconeCrayon = () => (
  <Icone taille={18} trait={2.5}><path d="M4 20 L5 15 L16 4 L20 8 L9 19 Z" /></Icone>
);
export const IconeGauche = () => (
  <Icone taille={20} trait={3.5}><path d="M15 5 L8 12 L15 19" /></Icone>
);
export const IconeDroite = () => (
  <Icone taille={20} trait={3.5}><path d="M9 5 L16 12 L9 19" /></Icone>
);
