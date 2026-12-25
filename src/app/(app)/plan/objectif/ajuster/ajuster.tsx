"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Curseur, Segments } from "@/composants/controles";
import { preparerDemande, type Contexte } from "@/domaines/plans/demande";
import { genererPlan, longueVisee, resumerPlan } from "@/domaines/plans/generer";
import type { Objectif } from "@/domaines/plans/objectif";
import { NOMS_PAUSE, type Reglages } from "@/domaines/plans/reglages";
import { JOURS, dateCourte } from "@/lib/dates";
import { heuresMinutes, nombre } from "@/lib/formats";
import { modifierReglages, type Brouillon } from "../../parcours";
import { AvecBrouillon } from "../avec-brouillon";
import { SeancesParSport } from "../seances-par-sport";
import { AjouterPause } from "./ajouter-pause";
import { DireAuCoach } from "./dire-au-coach";

export function Ajuster({ contexte, ia }: { contexte: Contexte; ia: boolean }) {
  return (
    <AvecBrouillon>
      {({ reglages }, brouillon) => (
        <Formulaire contexte={contexte} ia={ia} reglages={reglages} brouillon={brouillon} />
      )}
    </AvecBrouillon>
  );
}

function Formulaire({
  contexte,
  ia,
  reglages: r,
  brouillon: { objectif, origine, depart = r },
}: {
  contexte: Contexte;
  ia: boolean;
  reglages: Reglages;
  brouillon: Brouillon;
}) {
  const avant = useMemo(() => chiffres(contexte, objectif, depart, origine), [contexte, objectif, depart, origine]);
  const apres = useMemo(() => chiffres(contexte, objectif, r, origine), [contexte, objectif, r, origine]);
  const pics = choixPic(objectif, r);

  return (
    <div className="ecran-corps ecran-corps--etroit">
      <DireAuCoach ia={ia} objectif={objectif} reglages={r} />

      <section className="carte" aria-live="polite">
        <h2 className="titre-section">Ce qui change</h2>
        <table className="tableau">
          <thead>
            <tr><th scope="col"><span className="lecteur-ecran">Mesure</span></th><th scope="col">Avant</th><th scope="col">Après</th></tr>
          </thead>
          <tbody>
            <Mesure nom="Pic / semaine" avant={heuresMinutes(avant.minutesPic * 60)} apres={heuresMinutes(apres.minutesPic * 60)} />
            <Mesure nom="Plus longue" avant={`${nombre(avant.longueKm, 1)} km`} apres={`${nombre(apres.longueKm, 1)} km`} />
            <Mesure nom="Dénivelé total" avant={`${nombre(avant.deniveleM)} m`} apres={`${nombre(apres.deniveleM)} m`} />
            <Mesure nom="Séances" avant={String(avant.seances)} apres={String(apres.seances)} />
          </tbody>
        </table>
      </section>

      <Contraintes reglages={r} />
      <AjouterPause aujourdhui={contexte.aujourdhui} pauses={r.pauses} />

      <section className="carte" style={{ gap: 20 }}>
        <Curseur
          nom="Progression"
          min="Prudente"
          max="Ambitieuse"
          valeur={r.intensite}
          onChange={(intensite) => modifierReglages({ intensite })}
        />
        <Curseur
          nom="Volume de départ"
          min="Plus bas"
          max="Plus haut"
          valeur={r.volume}
          onChange={(volume) => modifierReglages({ volume })}
        />
        {pics.length > 1 ? (
          <Segments
            legende="Plus longue sortie visée"
            valeur={r.picLongueKm === null ? "auto" : String(r.picLongueKm)}
            onChange={(v) => modifierReglages({ picLongueKm: v === "auto" ? null : Number(v) })}
            options={[
              { valeur: "auto", nom: "Auto" },
              ...pics.map((km) => ({ valeur: String(km), nom: `${km} km` })),
            ]}
          />
        ) : null}
        <Segments
          legende="Séances par semaine"
          valeur={String(r.joursParSemaine)}
          onChange={(v) => modifierReglages({ joursParSemaine: Number(v) })}
          options={["2", "3", "4", "5", "6"].map((v) => ({ valeur: v, nom: v }))}
        />
      </section>
      <SeancesParSport reglages={r} />

      <div className="actions">
        <Link href="/plan/objectif/propose" className="bouton">
          Voir le plan
        </Link>
      </div>
    </div>
  );
}

const chiffres = (contexte: Contexte, objectif: Objectif, reglages: Reglages, origine: string | null) =>
  resumerPlan(genererPlan(preparerDemande(contexte, objectif, reglages, origine)));

function Mesure({ nom, avant, apres }: { nom: string; avant: string; apres: string }) {
  return (
    <tr>
      <th scope="row">{nom}</th>
      <td>{avant}</td>
      <td>{avant === apres ? "=" : <strong>{apres}</strong>}</td>
    </tr>
  );
}

/** Trois distances autour de la valeur automatique, plus celle déjà choisie. */
function choixPic(objectif: Objectif, r: Reglages): number[] {
  const visee = longueVisee(objectif);
  if (visee === null) return r.picLongueKm === null ? [] : [r.picLongueKm];
  const max = Math.min(50, objectif.distanceKm ?? 50);
  const choix = [0.75, 0.9, 1.15].map((f) => Math.round(visee * f)).filter((km) => km >= 5 && km <= max);
  if (r.picLongueKm !== null) choix.push(r.picLongueKm);
  return [...new Set(choix)].sort((a, b) => a - b);
}

/** Tout ce qui limite le plan, avec un bouton pour l'enlever. */
function Contraintes({ reglages: r }: { reglages: Reglages }) {
  const jour = (rang: number) => JOURS[rang]?.nom ?? "";
  const sans = <T,>(liste: T[], i: number) => liste.filter((_, j) => j !== i);
  const noms = { natation: "Natation", muscu: "Muscu", velo: "Vélo" };
  const lignes: { cle: string; texte: string; enlever: () => void }[] = [
    ...r.pauses.map((p, i) => ({
      cle: `p${p.debut}${p.fin}${p.type}`,
      texte: `${p.motif || NOMS_PAUSE[p.type]}${p.type === "sans_course" && p.motif ? ", sans course" : ""} · ${dateCourte(p.debut)} au ${dateCourte(p.fin)}`,
      enlever: () => modifierReglages({ pauses: sans(r.pauses, i) }),
    })),
    ...r.joursFixes.map((f, i) => ({
      cle: `f${f.rang}`,
      texte: `${noms[f.sport]} le ${jour(f.rang)}`,
      enlever: () => modifierReglages({ joursFixes: sans(r.joursFixes, i) }),
    })),
    ...r.dureesMax.map((d, i) => ({
      cle: `d${d.rang}`,
      texte: `${d.minutes} min au plus le ${jour(d.rang)}`,
      enlever: () => modifierReglages({ dureesMax: sans(r.dureesMax, i) }),
    })),
    ...r.joursExclus.map((j) => ({
      cle: `e${j}`,
      texte: `Rien le ${jour(j)}`,
      enlever: () => modifierReglages({ joursExclus: r.joursExclus.filter((x) => x !== j) }),
    })),
    ...(r.sansIntensite
      ? [{ cle: "s", texte: "Sorties faciles seulement", enlever: () => modifierReglages({ sansIntensite: false }) }]
      : []),
  ];
  if (lignes.length === 0) return null;
  return (
    <section className="carte">
      <h2 className="etiquette">Tes contraintes</h2>
      <div className="puces">
        {lignes.map((l) => (
          <button key={l.cle} type="button" className="puce-choix" aria-label={`Enlever : ${l.texte}`} onClick={l.enlever}>
            {l.texte} ×
          </button>
        ))}
      </div>
    </section>
  );
}
