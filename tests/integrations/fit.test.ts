import { describe, expect, it } from "vitest";
import { compterTempsFc, lireFit, tracerFc, tracerProfil } from "@/integrations/fit/lire";
import { DEBUT, fitDeTrail } from "./_fit";

describe("lecture d'un fichier FIT", () => {
  it("lit le résumé, les tours et le profil", () => {
    const fit = lireFit(fitDeTrail());
    expect(fit).toMatchObject({
      debut: DEBUT,
      sport: "trail",
      dureeS: 3600,
      distanceM: 10_000,
      denivelePositifM: 200,
      fcMoyenne: 143,
      fcMax: 171,
      caloriesKcal: 700,
    });
    expect(fit.details.tours).toEqual([
      { distanceM: 5000, dureeS: 1800, fc: 135, deniveleM: 0 },
      { distanceM: 5000, dureeS: 1800, fc: 150, deniveleM: 0 },
    ]);
    expect(fit.details.profil).toHaveLength(60);
    expect(fit.details.profil[0]).toBe(0);
    expect(Math.max(...fit.details.profil)).toBeGreaterThan(190);
  });

  it.each([
    [{ sport: "swimming", subSport: "lapSwimming" }, "natation"],
    [{ sport: "training", subSport: "strengthTraining" }, "muscu"],
    [{ sport: "running", subSport: "generic" }, "course"],
    [{ sport: "rowing", subSport: "generic" }, "autre"],
  ])("reconnaît le sport %o", (session, attendu) => {
    expect(lireFit(fitDeTrail(session)).sport).toBe(attendu);
  });

  it("refuse autre chose qu'un FIT", () => {
    expect(() => lireFit(new TextEncoder().encode("<html>erreur</html>"))).toThrow();
  });

  it("ne trace rien sans distance ni altitude", () => {
    expect(tracerProfil([])).toEqual([]);
    expect(tracerProfil([{ distance: 0 }, { distance: 10 }])).toEqual([]);
  });

  it("compte le temps à chaque fréquence, sans les pauses", () => {
    const point = (s: number, heartRate?: number) => ({ timestamp: new Date(s * 1000), heartRate });
    expect(
      compterTempsFc([point(0, 140), point(1, 140), point(3, 150), point(300, 120), point(301), point(302, 130)]),
    ).toEqual({ "140": 3, "120": 1 });
  });

  it("trace la fréquence cardiaque par tranche de temps", () => {
    const points = Array.from({ length: 601 }, (_, s) => ({ timestamp: new Date(s * 1000), heartRate: s < 300 ? 120 : 160 }));
    const courbe = tracerFc(points);
    expect(courbe).toHaveLength(60);
    expect([courbe[0], courbe[29], courbe[30], courbe[59]]).toEqual([120, 120, 160, 160]);
    expect(tracerFc([])).toEqual([]);
  });

  it("compte les pas à pied seulement", () => {
    expect(lireFit(fitDeTrail({ avgCadence: 82 })).details.cadence).toBe(164);
    expect(lireFit(fitDeTrail({ sport: "cycling", subSport: "road", avgCadence: 82 })).details.cadence).toBeNull();
  });
});
