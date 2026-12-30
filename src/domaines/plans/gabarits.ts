import type { CodeSport } from "@/domaines/entrainements/sports";
import type { Phase, Role } from "./generer";

/** Contenu écrit d'une séance, à partir de sa durée et du moment du plan. */
export function decrireSeance(s: {
  role: Role;
  sport: CodeSport;
  phase: Phase;
  minutes: number;
  /** Fait alterner les séances d'une semaine à l'autre. */
  tour: number;
  enCotes: boolean;
  /** Douleur ou blessure : aucun exercice de jambes. */
  sansJambes?: boolean;
}): { titre: string; details: string } {
  if (s.sport === "natation") {
    return s.tour % 2 === 0
      ? { titre: "Natation aérobie", details: "200 m facile · longueurs de 100 m à l’aise, 15 s de pause · 100 m facile" }
      : { titre: "Natation technique", details: "200 m facile · 8 × 50 m éducatifs · nage continue à l’aise · 100 m facile" };
  }
  if (s.sport === "muscu" && s.sansJambes) {
    return { titre: "Haut du corps", details: "Pompes 3 × 10 · tirage 3 × 8 · développé épaules 3 × 10 · gainage 3 × 40 s" };
  }
  if (s.sport === "muscu") {
    return s.tour % 2 === 0
      ? { titre: "Force jambes", details: "Squat 4 × 6 · fentes 3 × 10 · mollets 3 × 12 · gainage 3 × 40 s" }
      : { titre: "Force et gainage", details: "Soulevé de terre 4 × 6 · montées sur banc 3 × 10 · tirage 3 × 8 · gainage 3 × 40 s" };
  }
  if (s.sport === "velo") {
    return { titre: "Vélo facile", details: "Tout à l’aise, en moulinant" };
  }
  if (s.role === "longue") {
    return {
      titre: "Sortie longue",
      details: s.enCotes
        ? "À l’aise du début à la fin, marche dans les grosses montées"
        : "À l’aise du début à la fin",
    };
  }
  if (s.role === "qualite") return qualite(s);
  return { titre: "Sortie facile", details: "Tu dois pouvoir parler sans t’essouffler" };
}

type Bloc = { titre: string; effort: string; minutes: number; pause: number; nomPause: string };

const COTES: Record<Phase, Bloc> = {
  base: { titre: "Côtes courtes", effort: "1 min en côte", minutes: 1, pause: 2, nomPause: "2 min de descente facile" },
  developpement: { titre: "Côtes longues", effort: "3 min en côte", minutes: 3, pause: 3, nomPause: "3 min de descente facile" },
  affutage: { titre: "Rappel en côte", effort: "1 min en côte", minutes: 1, pause: 2, nomPause: "2 min de descente facile" },
};
const PLAT: Record<Phase, Bloc> = {
  base: { titre: "Fractionné court", effort: "1 min rapide", minutes: 1, pause: 1, nomPause: "1 min facile" },
  developpement: { titre: "Allure soutenue", effort: "8 min soutenu", minutes: 8, pause: 2, nomPause: "2 min facile" },
  affutage: { titre: "Rappel d’allure", effort: "3 min soutenu", minutes: 3, pause: 2, nomPause: "2 min facile" },
};

function qualite(s: { phase: Phase; minutes: number; tour: number; enCotes: boolean }) {
  // En trail, une séance sur trois se fait sur le plat.
  const b = (s.enCotes && s.tour % 3 !== 2 ? COTES : PLAT)[s.phase];
  // Pas plus de 24 min d'effort, et au moins 20 min faciles autour.
  const fois = Math.max(
    2,
    Math.min(12, Math.floor(24 / b.minutes), Math.floor((s.minutes - 20) / (b.minutes + b.pause))),
  );
  const reste = s.minutes - fois * (b.minutes + b.pause);
  const fin = Math.max(5, Math.floor(reste * 0.4));
  return {
    titre: b.titre,
    details: `${Math.max(5, reste - fin)} min facile · ${fois} × ${b.effort}, ${b.nomPause} · ${fin} min facile`,
  };
}
