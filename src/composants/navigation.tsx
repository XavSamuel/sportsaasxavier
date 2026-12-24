"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Rayures } from "./base";
import {
  IconeAccueil,
  IconeNutrition,
  IconePlan,
  IconeSante,
  IconeSeances,
} from "./icones";

const ONGLETS = [
  { href: "/", nom: "Accueil", Icone: IconeAccueil, aussi: ["/bilan", "/reglages"] },
  { href: "/seances", nom: "Séances", Icone: IconeSeances, aussi: [] },
  { href: "/plan", nom: "Plan", Icone: IconePlan, aussi: [] },
  { href: "/nutrition", nom: "Nutrition", Icone: IconeNutrition, aussi: [] },
  { href: "/sante", nom: "Santé", Icone: IconeSante, aussi: [] },
];

const dansOnglet = (chemin: string, base: string) =>
  base === "/" ? chemin === "/" : chemin === base || chemin.startsWith(`${base}/`);

export function BarreOnglets({ chemin }: { chemin?: string }) {
  return (
    <nav aria-label="Navigation principale" className="onglets">
      <Rayures fines />
      <div className="onglets-liste">
        {ONGLETS.map(({ href, nom, Icone, aussi }) => {
          const actif =
            chemin !== undefined && [href, ...aussi].some((b) => dansOnglet(chemin, b));
          return (
            <Link key={href} href={href} className="onglet" aria-current={actif ? "page" : undefined}>
              <Icone />
              <span>{nom}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function Navigation() {
  return <BarreOnglets chemin={usePathname()} />;
}
