import { describe, expect, it } from "vitest";
import {
  ajouterJours,
  dateDuJour,
  dateLongue,
  dateValide,
  debutDuMois,
  lundiDe,
  numeroSemaine,
  rangDuJour,
  semainesEntre,
} from "@/lib/dates";

describe("dates", () => {
  it("garde la date locale le soir, quand le serveur (UTC) est déjà demain", () => {
    expect(dateDuJour(new Date("2026-12-28T03:30:00Z"))).toBe("2026-12-27");
    expect(dateDuJour(new Date("2026-07-02T03:59:00Z"))).toBe("2026-07-01");
  });

  it("refuse une date qui n'existe pas", () => {
    expect(dateValide("2028-02-29")).toBe(true);
    for (const d of ["2026-02-29", "2026-13-01", "demain", ""]) expect(dateValide(d)).toBe(false);
  });

  it("change de mois, même au changement d'année", () => {
    expect(debutDuMois("2026-12-31", 1)).toBe("2027-01-01");
    expect(debutDuMois("2027-01-15", -1)).toBe("2026-12-01");
  });

  it("fait commencer la semaine le lundi", () => {
    expect(rangDuJour("2026-12-27")).toBe(6);
    expect(lundiDe("2026-12-27")).toBe("2026-12-21");
    expect(lundiDe("2026-12-21")).toBe("2026-12-21");
  });

  it("numérote les semaines selon ISO 8601, même au changement d'année", () => {
    expect(numeroSemaine("2026-12-24")).toBe(52);
    expect(numeroSemaine("2027-01-01")).toBe(53);
    expect(numeroSemaine("2027-01-04")).toBe(1);
  });

  it("passe les changements d'heure sans perdre un jour", () => {
    expect(ajouterJours("2027-03-13", 2)).toBe("2027-03-15");
    expect(semainesEntre("2026-12-27", "2027-09-12")).toBe(37);
  });

  it("écrit les dates en français", () => {
    expect(dateLongue("2026-12-24")).toBe("jeudi 24 décembre");
  });
});
