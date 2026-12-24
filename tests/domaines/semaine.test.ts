import { describe, expect, it } from "vitest";
import { lireSemaine } from "@/domaines/plans/exemples";
import { totauxSemaine } from "@/domaines/plans/semaine";

describe("semaine", () => {
  it("ne compte que les séances faites", async () => {
    const semaine = await lireSemaine("2026-12-21", "2026-12-24");
    expect(semaine.map((j) => j.statut)).toEqual([
      "faite", "faite", "faite", "aujourdhui", "prevue", "prevue", "prevue",
    ]);
    expect(totauxSemaine(semaine)).toEqual({
      distanceM: 11600, dureeS: 9120, deniveleM: 410, faites: 3, prevues: 7,
    });
  });
});
