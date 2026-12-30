import { describe, expect, it } from "vitest";
import { conseiller } from "@/domaines/conseils/conseils";
import type { Contexte } from "@/domaines/conseils/constat";
import type { Seance, TempsFc } from "@/domaines/entrainements/seance";
import { calendrier } from "@/domaines/plans/calendrier";
import { lireProposition, type SeancePrevue } from "@/domaines/plans/prevue";
import { ajouterJours } from "@/lib/dates";

const DIMANCHE = "2026-12-27";
let numero = 0;

/** Séance faite il y a `jours` jours : 10 km en 1 h, plat, 150 bpm. */
const faite = (jours: number, plus: Partial<Seance> = {}): Seance => ({
  id: String(++numero), date: ajouterJours(DIMANCHE, -jours), sport: "trail", titre: "Sortie",
  source: "coros", dureeS: 3600, distanceM: 10_000, deniveleM: 0, fcMoyenne: 150,
  profil: [], tours: [], ...plus,
});
const prevue = (jours: number, plus: Partial<SeancePrevue> = {}): SeancePrevue => ({
  id: String(++numero), date: ajouterJours(DIMANCHE, jours), sport: "trail", titre: "Prévue",
  dureeS: 3600, distanceM: 0, deniveleM: 0, details: "", faite: false, ...plus,
});

function conseils(
  seances: Seance[],
  { prevues = [], fc }: { prevues?: SeancePrevue[]; fc?: (s: Seance) => TempsFc } = {},
) {
  const ctx: Contexte = {
    aujourdhui: DIMANCHE,
    seances,
    tempsFc: new Map(fc ? seances.map((s) => [s.id, fc(s)]) : []),
    jours: calendrier(prevues, seances, ajouterJours(DIMANCHE, -28), 36, DIMANCHE),
  };
  return conseiller(ctx);
}
const sur = (liste: ReturnType<typeof conseils>, sujet: string) => liste.find((c) => c.sujet === sujet);

/** Deux sorties par semaine sur 12 semaines. */
const regulier = (plus: (jours: number) => Partial<Seance> = () => ({})) =>
  Array.from({ length: 24 }, (_, i) => Math.floor(i * 3.5) + 1).map((j) => faite(j, plus(j)));

describe("coach : prudence", () => {
  it("ne dit rien sans historique", () => {
    expect(conseils([])).toEqual([]);
    expect(conseils([faite(0), faite(3)])).toEqual([]);
  });
  it("donne un seul constat par sujet, toujours avec des chiffres", () => {
    const liste = conseils([...regulier(), faite(2, { sport: "muscu" })]);
    expect(new Set(liste.map((c) => c.sujet)).size).toBe(liste.length);
    for (const c of liste) {
      expect(c.valeur).toMatch(/\d/);
      expect(c.barres.every((b) => b.part >= 0 && b.part <= 100)).toBe(true);
    }
  });
});

describe("coach : charge", () => {
  it("signale une sortie bien plus longue que d'habitude", () => {
    const c = sur(conseils([...regulier(), faite(1, { distanceM: 16_000 })]), "charge");
    expect(c).toMatchObject({ ton: "attention", etiquette: "Plus longue sortie", valeur: "16", ecart: "+60\u00a0%" });
    expect(c?.barres.map((b) => b.valeur)).toEqual(["16 km", "10 km"]);
    expect(c?.action?.nom).toBe("+ Sortie facile mardi");
  });
  it("accepte une hausse de 10 %", () => {
    expect(sur(conseils(regulier((j) => (j === 1 ? { distanceM: 11_000 } : {}))), "charge")?.ton).toBe("repere");
  });
  it("signale un dénivelé inhabituel et propose d'alléger la séance prévue", () => {
    const seances = regulier((j) => ({ deniveleM: j < 7 ? 600 : 200 }));
    const p = prevue(6);
    const c = sur(conseils(seances, { prevues: [p] }), "charge");
    expect(c).toMatchObject({ etiquette: "Dénivelé en 7 jours", ecart: "+200\u00a0%" });
    expect(c?.action).toEqual({ nom: "Alléger samedi", href: `/plan/seance/${p.id}/modifier` });
  });
  it("ne parle pas de semaine légère si une séance reste à faire aujourd'hui", () => {
    const seances = regulier((j) => (j < 7 ? { dureeS: 1200, distanceM: 3000 } : {}));
    expect(sur(conseils(seances), "charge")).toMatchObject({ ecart: "−67\u00a0%", action: { nom: "+ Sortie facile mardi" } });
    expect(sur(conseils(seances, { prevues: [prevue(0)] }), "charge")).toBeUndefined();
  });
});

describe("coach : intensité", () => {
  const melange = (facile: number) => (): TempsFc => ({
    "140": facile * 36, "160": (100 - facile) * 36 - 60, "190": 60,
  });
  it("signale des sorties faciles trop rapides, avec un plafond", () => {
    const c = sur(conseils(regulier(), { fc: melange(50) }), "intensite");
    expect(c).toMatchObject({ ton: "attention", valeur: "50", ecart: "Cible 80\u00a0%" });
    expect(c?.barres[0].nom).toContain("sous 152 bpm");
    expect(new URLSearchParams(c?.action?.href.split("?")[1]).get("details")).toContain("152 bpm");
  });
  it("félicite quand c'est bien dosé", () => {
    expect(sur(conseils(regulier(), { fc: melange(80) }), "intensite")?.ton).toBe("bravo");
  });
  it("se tait sans FC max crédible ou avec trop de fichiers non relus", () => {
    expect(sur(conseils(regulier(), { fc: () => ({ "150": 3600 }) }), "intensite")).toBeUndefined();
    expect(sur(conseils(regulier()), "intensite")).toBeUndefined();
  });
});

describe("coach : progression", () => {
  const plusVite = (j: number) => (j < 28 ? { dureeS: 3300 } : {});
  it("voit une meilleure allure à cœur égal", () => {
    const c = sur(conseils(regulier(plusVite)), "progression");
    expect(c).toMatchObject({ ton: "bravo", valeur: "5:30", ecart: "+9\u00a0% vitesse" });
    expect(c?.barres.map((b) => b.valeur)).toEqual(["5:30 /km", "6:00 /km"]);
  });
  it("ne prend pas un cœur plus haut pour un progrès", () => {
    const c = sur(conseils(regulier((j) => (j < 28 ? { dureeS: 3400, fcMoyenne: 158 } : {}))), "progression");
    expect(c?.ton).toBe("repere");
  });
  it("compte les montées, et refuse des parcours trop différents", () => {
    const monte = (deniveleM: number) =>
      sur(conseils(regulier((j) => (j < 28 ? { deniveleM, dureeS: 3600 + deniveleM * 3.6 } : {}))), "progression");
    expect(monte(100)).toMatchObject({ ton: "repere", ecart: "0\u00a0% vitesse" });
    expect(monte(400)).toBeUndefined();
  });
  it("ne propose pas de côtes après un excès", () => {
    const c = sur(conseils([...regulier(plusVite), faite(1, { distanceM: 16_000, dureeS: 5280 })]), "progression");
    expect(c?.ton).toBe("bravo");
    expect(c?.action).toBeNull();
  });
});

describe("coach : équilibre", () => {
  it("repère le sport prévu mais sauté", () => {
    const prevues = [-3, -10, -17].map((j) => prevue(j, { sport: "muscu" }));
    const faites = [prevue(-1), prevue(-4)];
    const c = sur(conseils(regulier(), { prevues: [...prevues, ...faites] }), "equilibre");
    expect(c).toMatchObject({ etiquette: "Muscu, 4 semaines", valeur: "0/3" });
    expect(c?.action?.href).toContain("sport=muscu");
  });
  it("repère un sport habituel absent, et renvoie à la séance déjà prévue", () => {
    const seances = [...regulier(), ...[9, 16, 23].map((j) => faite(j, { sport: "muscu", distanceM: 0 }))];
    expect(sur(conseils(seances), "equilibre")).toMatchObject({
      etiquette: "Muscu, 7 jours", valeur: "0", barres: [{ valeur: "3/4", part: 75 }],
    });
    const p = prevue(3, { sport: "muscu" });
    expect(sur(conseils(seances, { prevues: [p] }), "equilibre")?.action?.href).toBe(`/plan/seance/${p.id}`);
  });
  it("ne propose jamais deux séances le même jour", () => {
    const seances = [...regulier((j) => (j < 7 ? { dureeS: 1200, distanceM: 3000 } : {})),
      ...[9, 16, 23].map((j) => faite(j, { sport: "muscu", distanceM: 0 }))];
    const jours = conseils(seances).flatMap((c) => new URLSearchParams(c.action?.href.split("?")[1]).get("date") ?? []);
    expect(jours.length).toBeGreaterThan(1);
    expect(new Set(jours).size).toBe(jours.length);
  });
});

describe("proposition dans l'adresse", () => {
  it("remplit le formulaire, et ignore une adresse invalide", () => {
    expect(lireProposition({ sport: "muscu", titre: "Courte", minutes: "90", details: "x" }, DIMANCHE)).toMatchObject({
      sport: "muscu", titre: "Courte", heures: "1", minutes: "30", date: DIMANCHE,
    });
    expect(lireProposition({ sport: "repos" }, DIMANCHE)).toBeNull();
    expect(lireProposition({}, DIMANCHE)).toBeNull();
  });
});
