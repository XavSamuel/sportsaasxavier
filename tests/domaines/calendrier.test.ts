import { describe, expect, it } from "vitest";
import { calendrier, deplacable, deplacerEntree, totauxCalendrier, type SeanceFaite } from "@/domaines/plans/calendrier";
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

describe("calendrier : faite un autre jour", () => {
  // Du lundi 21 au dimanche 27 ; on regarde le lundi 28.
  const semaine = (prevues: SeancePrevue[], faites: SeanceFaite[], aujourdhui = "2026-12-28") =>
    statuts(calendrier(prevues, faites, "2026-12-21", 7, aujourdhui)).flatMap((j, i) => j.map((e) => [i, ...e]));
  it("relie la sortie du vendredi faite le samedi, au jour où elle a été faite", () => {
    expect(semaine([prevue("a", "2026-12-25", "trail")], [faite("x", "2026-12-26", "trail")])).toEqual([[5, "a", "x", "faite"]]);
  });
  it("accepte deux jours avant ou après, pas trois, et pas un autre sport", () => {
    const p = [prevue("a", "2026-12-24", "trail")];
    expect(semaine(p, [faite("x", "2026-12-22", "course")])).toEqual([[1, "a", "x", "faite"]]);
    expect(semaine(p, [faite("x", "2026-12-26", "trail")])).toEqual([[5, "a", "x", "faite"]]);
    expect(semaine(p, [faite("x", "2026-12-27", "trail")])).toEqual([[3, "a", undefined, "manquee"], [6, undefined, "x", "faite"]]);
    expect(semaine(p, [faite("x", "2026-12-25", "muscu")])).toEqual([[3, "a", undefined, "manquee"], [4, undefined, "x", "faite"]]);
  });
  it("ne prend jamais la séance d'un autre jour prévu, ni deux fois la même", () => {
    const p = [prevue("a", "2026-12-24", "trail"), prevue("b", "2026-12-25", "trail")];
    expect(semaine(p, [faite("x", "2026-12-25", "trail")])).toEqual([[3, "a", undefined, "manquee"], [4, "b", "x", "faite"]]);
    expect(semaine(p, [faite("x", "2026-12-26", "trail")])).toEqual([[3, "a", undefined, "manquee"], [5, "b", "x", "faite"]]);
  });
  it("décale toute une semaine d'un jour", () => {
    const p = ["21", "23", "25"].map((j) => prevue(j, `2026-12-${j}`, "trail"));
    const f = ["22", "24", "26"].map((j) => faite(j, `2026-12-${j}`, "trail"));
    expect(semaine(p, f).map((e) => [e[1], e[2]])).toEqual([["21", "22"], ["23", "24"], ["25", "26"]]);
  });
  it("laisse une séance encore à venir, ou d'aujourd'hui, au programme", () => {
    const p = [prevue("a", "2026-12-25", "trail"), prevue("b", "2026-12-26", "trail")];
    expect(semaine(p, [faite("x", "2026-12-24", "trail")], "2026-12-25")).toEqual([
      [3, undefined, "x", "faite"], [4, "a", undefined, "prevue"], [5, "b", undefined, "prevue"],
    ]);
  });
  it("donne la même réponse des deux côtés d'un changement de semaine", () => {
    const p = [prevue("a", "2026-12-27", "trail")];
    const f = [faite("x", "2026-12-28", "trail")];
    expect(statuts(calendrier(p, f, "2026-12-21", 7, "2026-12-30")).flat()).toEqual([]);
    expect(statuts(calendrier(p, f, "2026-12-28", 7, "2026-12-30")).flat()).toEqual([["a", "x", "faite"]]);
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

describe("déplacer une séance", () => {
  const jours = calendrier(
    [prevue("2", "2026-12-28", "trail"), prevue("9", "2026-12-30", "muscu"), prevue("10", "2026-12-31", "velo")],
    [faite("x", "2026-12-29", "course")],
    "2026-12-28", 4, "2026-12-30",
  );
  it("la range au nouveau jour, dans l'ordre de la base", () => {
    expect(statuts(deplacerEntree(jours, "9", "2026-12-31", "2026-12-30"))[3]).toEqual([
      ["9", undefined, "prevue"], ["10", undefined, "prevue"],
    ]);
  });
  it("garde la séance faite un autre jour, et libère la sienne si la prévue s'en va", () => {
    expect(statuts(jours)[1]).toEqual([["2", "x", "faite"]]);
    const apres = statuts(deplacerEntree(jours, "2", "2026-12-31", "2026-12-30"));
    expect(apres[1]).toEqual([[undefined, "x", "faite"]]);
    expect(apres[3][0]).toEqual(["2", undefined, "prevue"]);
  });
  it("ne laisse pas glisser une séance faite", () => {
    expect(jours.flatMap((j) => j.entrees).filter(deplacable).map((e) => e.prevue?.id)).toEqual(["9", "10"]);
  });
});
