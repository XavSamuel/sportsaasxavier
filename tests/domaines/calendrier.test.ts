import { describe, expect, it } from "vitest";
import { calendrier, totauxCalendrier, type SeanceFaite } from "@/domaines/plans/calendrier";
import { resumer, validerPrevue, versSaisie, type SaisiePrevue, type SeancePrevue } from "@/domaines/plans/prevue";

const prevue = (id: string, date: string, sport: SeancePrevue["sport"], faite = false): SeancePrevue => ({
  id, date, sport, titre: id, dureeS: 3600, distanceM: 0, deniveleM: 0, details: "", faite,
});
const faite = (id: string, date: string, sport: SeanceFaite["sport"]): SeanceFaite => ({
  id, date, sport, titre: id, dureeS: 1800, distanceM: 5000, deniveleM: 0,
});
const statuts = (jours: ReturnType<typeof calendrier>) =>
  jours.map((j) => j.entrees.map((e) => [e.prevue?.id, e.faite?.id, e.statut]));

describe("calendrier", () => {
  it("associe prévu et fait par jour et par sport", () => {
    const jours = calendrier(
      [prevue("a", "2026-12-21", "trail"), prevue("b", "2026-12-21", "muscu"), prevue("c", "2026-12-23", "natation")],
      [faite("x", "2026-12-21", "course"), faite("y", "2026-12-22", "velo")],
      "2026-12-21", 3, "2026-12-23",
    );
    expect(statuts(jours)).toEqual([
      [["a", "x", "faite"], ["b", undefined, "manquee"]],
      [[undefined, "y", "faite"]],
      [["c", undefined, "prevue"]],
    ]);
    expect(totauxCalendrier(jours)).toEqual({
      prevues: 3, prevuesFaites: 1, faites: 2, dureePrevueS: 10800, dureeFaiteS: 3600,
    });
  });

  it("préfère le sport exact et n'utilise une séance faite qu'une fois", () => {
    const jours = calendrier(
      [prevue("a", "2026-12-21", "trail"), prevue("b", "2026-12-21", "course")],
      [faite("x", "2026-12-21", "course")],
      "2026-12-21", 1, "2026-12-21",
    );
    expect(statuts(jours)).toEqual([[["a", undefined, "prevue"], ["b", "x", "faite"]]]);
  });

  it("donne la vraie séance à celle d'où Xavier est parti", () => {
    const jours = calendrier(
      [prevue("a", "2026-12-21", "muscu"), prevue("b", "2026-12-21", "muscu", true)],
      [faite("x", "2026-12-21", "muscu")],
      "2026-12-21", 1, "2026-12-21",
    );
    expect(statuts(jours)).toEqual([[["a", undefined, "prevue"], ["b", "x", "faite"]]]);
  });

  it("compte une séance cochée à la main pour sa durée prévue", () => {
    const jours = calendrier([prevue("a", "2026-12-21", "muscu", true)], [], "2026-12-21", 1, "2026-12-24");
    expect(jours[0].entrees[0].statut).toBe("faite");
    expect(totauxCalendrier(jours).dureeFaiteS).toBe(3600);
  });
});

describe("séance prévue", () => {
  const saisie: SaisiePrevue = {
    sport: "trail", titre: " Longue ", date: "2026-12-27", heures: "2", minutes: "15",
    distance: "18,5", denivele: "650", details: "",
  };
  it("lit les champs, puis les remet dans le formulaire", () => {
    const r = validerPrevue(saisie);
    if ("erreurs" in r) throw new Error("saisie refusée");
    expect(r.contenu).toMatchObject({ titre: "Longue", dureeS: 8100, distanceM: 18500, deniveleM: 650 });
    expect(versSaisie(r.contenu)).toEqual({ ...saisie, titre: "Longue" });
    expect(resumer(r.contenu)).toBe("18,5 km · 2:15 · 650 m D+");
  });
  it("compte la natation en mètres et ignore les champs cachés", () => {
    expect(validerPrevue({ ...saisie, sport: "natation", distance: "1500" })).toMatchObject({
      contenu: { distanceM: 1500, deniveleM: 0 },
    });
    expect(validerPrevue({ ...saisie, sport: "muscu", titre: "", distance: "abc" })).toMatchObject({
      contenu: { titre: "Muscu", distanceM: 0 },
    });
  });
  it("accepte une séance sans chiffres et refuse l'illisible", () => {
    expect(validerPrevue({ ...saisie, heures: "", minutes: "", distance: "", denivele: "" })).toHaveProperty("contenu");
    expect(validerPrevue({ ...saisie, date: "2026-02-30", minutes: "x", distance: "-3", denivele: "a" })).toMatchObject({
      erreurs: { date: expect.any(String), duree: expect.any(String), distance: expect.any(String), denivele: expect.any(String) },
    });
    expect(validerPrevue({ ...saisie, sport: "repos" })).toHaveProperty("erreurs.sport");
  });
});
