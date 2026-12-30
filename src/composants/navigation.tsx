"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Rayures } from "./base";
import {
  IconeAccueil,
  IconeNutrition,
  IconePlan,
  IconeReglages,
  IconeSante,
  IconeSeances,
} from "./icones";

const ONGLETS = [
  { href: "/", nom: "Accueil", Icone: IconeAccueil, aussi: ["/bilan"] },
  { href: "/seances", nom: "Séances", Icone: IconeSeances, aussi: [] },
  // Son contenu dépend de l'adresse (?semaine=) : le préchargement complet se demande.
  { href: "/plan", nom: "Plan", Icone: IconePlan, aussi: [], complet: true },
  { href: "/nutrition", nom: "Nutrition", Icone: IconeNutrition, aussi: [] },
  { href: "/sante", nom: "Santé", Icone: IconeSante, aussi: [] },
  // Sur ordinateur seulement : sur téléphone, le lien est au bas de l'accueil.
  { href: "/reglages", nom: "Réglages", Icone: IconeReglages, aussi: [], ordinateur: true },
];

const dansOnglet = (chemin: string, base: string) =>
  base === "/" ? chemin === "/" : chemin === base || chemin.startsWith(`${base}/`);

export function BarreOnglets({ chemin }: { chemin?: string }) {
  return (
    <nav aria-label="Navigation principale" className="onglets">
      <Rayures fines />
      <div className="onglets-liste">
        {ONGLETS.map(({ href, nom, Icone, aussi, ordinateur, complet }) => {
          const actif =
            chemin !== undefined && [href, ...aussi].some((b) => dansOnglet(chemin, b));
          return (
            <Link key={href} href={href} prefetch={complet ?? "auto"} className={ordinateur ? "onglet onglet--ordinateur" : "onglet"} aria-current={actif ? "page" : undefined}>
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
