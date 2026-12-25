import { describe, expect, it } from "vitest";
import type { ClientMcp } from "@/integrations/coros/mcp";
import { lireActuelle, lireParJour } from "@/integrations/coros/reponses-sante";
import { synchroniserSante, type MesuresJour } from "@/integrations/coros/sante";

// Formes reconstituées d'après la documentation de COROS et les retours
// d'autres projets, pas copiées de vraies réponses.
const lire = (...p: Parameters<typeof lireParJour>) => Object.fromEntries(lireParJour(...p));

describe("mesures de santé de COROS", () => {
  it("lit le sommeil principal, pas les phases ni les siestes", () => {
    const texte = `Sleep Overview (2026-12-23 to 2026-12-24)
1. Date: 2026-12-23
   Sleep Score: 91
   Deep: 2h 8min
   Main Sleep: 7h 57min
   Naps: 25 min
2. Date: 2026-12-24
   Sleep Score: 0
   Main Sleep: 0 min
   Naps: 40 min`;
    expect(lire("sommeilMin", texte, { dediee: true })).toEqual({ "2026-12-23": 477 });
    const uneLigne = "2026-12-24: Sleep Score 91, Main Sleep 7h 57min, Deep 27%, Awake 5 min";
    expect(lire("sommeilMin", uneLigne, { dediee: true })).toEqual({ "2026-12-24": 477 });
  });

  it("lit l'exemple de la documentation COROS", () => {
    const texte = `Sleep Overview

2026-10-15
Sleep Score: 91
Daily Sleep: 8h 17min (incl. naps)
Main Sleep (asleep): 7h 57min
Deep Sleep Ratio: 27%
Awake Time: 5 min
Main Sleep Window: 2026-10-15 00:28 - 2026-10-15 08:30
Naps Total: 20 min`;
    expect(lire("sommeilMin", texte, { dediee: true })).toEqual({ "2026-10-15": 477 });
  });

  // Format d'une vraie réponse de décembre 2026 ; les chiffres sont inventés.
  it("gère une nuit absente, une sieste seule et une nuit avec sieste", () => {
    const texte = JSON.stringify(`Sleep Overview
========================
Note: each record below is dated by its wake-up day.

2026-11-02
Sleep Score: 0
Sleep detail for this day is not available yet.

2026-11-03
Sleep Score: -1
Daily Sleep: 1h 5min (incl. naps)
Sleep metrics scope: daily
Naps Total (asleep): 1h 5min
Naps Period (incl. awake): 1h 10min
Nap Window: 2026-11-03 14:00 - 2026-11-03 15:10

2026-11-04
Sleep Score: 80
Daily Sleep: 7h 12min (incl. naps)
Main Sleep Period (incl. awake): 7h 20min
Main Sleep (asleep): 7h 0min
Sleep metrics scope: daily
Deep Sleep Ratio: 20%
Awake Time: 20 min
Awake Count (>5 min): 0
Main Sleep Window: 2026-11-04 00:00 - 2026-11-04 07:20
Naps Total: 12 min (includes legacy reported durations)
Nap Window: 2026-11-04 16:00 - 2026-11-04 16:12

2026-11-05
Sleep Score: 0
Sleep detail for this day is not available yet.`);
    expect(lire("sommeilMin", texte, { dediee: true })).toEqual({ "2026-11-04": 420 });
  });

  it("lit la VFC moyenne, pas la plage normale ni la courbe", () => {
    const texte = `2026-12-24
  HRV Baseline: 42 ms
  Normal Range: 40-60 ms
  Average HRV: 52 ms (Normal)
2026-12-24 02:10: 71 ms`;
    expect(lire("vfcMs", texte, { dediee: true })).toEqual({ "2026-12-24": 52 });
    expect(lire("vfcMs", "2026-12-24 (Thu): 52 ms (normal range 40-60 ms)", { dediee: true })).toEqual({ "2026-12-24": 52 });
    expect(lire("vfcMs", "2026-12-24\nNormal range: 40 - 60 ms", { dediee: true })).toEqual({});
    expect(lire("vfcMs", '[{"happenDay":20261224,"avgHrv":52,"baseline":45}]', { dediee: true })).toEqual({ "2026-12-24": 52 });
  });

  it("lit la FC repos, avec son nom dans un résumé", () => {
    expect(lire("fcRepos", "2026-12-23: No data\n2026-12-24: 46 bpm", { dediee: true })).toEqual({ "2026-12-24": 46 });
    const resume = "2026-12-24\nAverage Heart Rate: 61 bpm\nResting Heart Rate: 46 bpm";
    expect(lire("fcRepos", resume, { dediee: false })).toEqual({ "2026-12-24": 46 });
    expect(lire("fcRepos", "2026-12-24: 61 bpm", { dediee: false })).toEqual({});
  });

  it("lit la récupération, sauf absente", () => {
    expect(lireActuelle("recuperation", "Recovery: 96%\nFull recovery in 5 h")).toBe(96);
    expect(lireActuelle("recuperation", "Recovery: -1%")).toBeNull();
    expect(lireActuelle("recuperation", "Recovery Level: 4\nCurrent Recovery (%): 96")).toBe(96);
    expect(lireActuelle("recuperation", "Load ratio: 80%")).toBeNull();
  });

  it("suit les outils offerts et continue malgré un refus", async () => {
    const appels: [string, object][] = [];
    const dates = { startDate: {}, endDate: {}, days: {} };
    const client: ClientMcp = {
      listerOutils: async () => [
        { name: "querySleepOverview", inputSchema: { properties: dates } },
        { name: "querySleepHrv", inputSchema: { properties: dates } },
        { name: "queryDailyHealthData", inputSchema: { properties: { days: {} } } },
        { name: "queryEvoLab", inputSchema: { properties: { section: {} } } },
      ],
      appeler: async (nom, p) => {
        appels.push([nom, p]);
        if (nom === "querySleepHrv") throw new Error("Refusé");
        if (nom === "querySleepOverview") return "2026-12-25: Main Sleep 8h 5min\n2025-12-25: Main Sleep 6h";
        if (nom === "queryDailyHealthData") return "2026-12-24\nResting Heart Rate: 46 bpm";
        return "Recovery: 88%";
      },
    };
    let gardes: MesuresJour[] = [];
    const bilan = await synchroniserSante(
      client,
      { enregistrer: async (jours) => void (gardes = jours) },
      { jours: 7 },
      () => Date.parse("2026-12-25T18:00:00Z"),
    );
    expect(gardes).toHaveLength(2);
    expect(gardes).toContainEqual({ date: "2026-12-25", sommeilMin: 485, recuperation: 88 });
    expect(gardes).toContainEqual({ date: "2026-12-24", fcRepos: 46 });
    expect(bilan.mesures.map((m) => m.jours)).toEqual([1, 0, 1, 1]);
    expect(bilan.mesures[1].reponse).toContain("Refusé");
    expect(appels).toContainEqual(["queryEvoLab", { section: "recovery" }]);
    expect(appels).toContainEqual(["querySleepOverview", { days: 7, startDate: "20261219", endDate: "20261225" }]);
  });

  it("remonte plus loin par tranches et choisit la bonne mesure", async () => {
    const appels: [string, object][] = [];
    const client: ClientMcp = {
      listerOutils: async () => [
        { name: "querySleepHrv", inputSchema: { properties: { startDate: {}, endDate: {}, days: {} } } },
        { name: "queryDailyHealthData", inputSchema: { properties: { days: {}, metric: { enum: ["steps", "heartRate", "sleep"] } } } },
        { name: "queryEvoLab", inputSchema: { properties: { section: {}, days: {} } } },
      ],
      appeler: async (nom, p) => {
        appels.push([nom, p]);
        if (nom === "queryDailyHealthData" && (p as { days: number }).days > 7) throw new Error("Max 7");
        return "";
      },
    };
    const bilan = await synchroniserSante(
      client, { enregistrer: async () => {} }, { jours: 28, decouvrir: true },
      () => Date.parse("2026-12-25T18:00:00Z"),
    );
    expect(appels.filter(([nom]) => nom === "querySleepHrv").map(([, p]) => p)).toEqual([
      { days: 7, startDate: "20261219", endDate: "20261225" },
      { days: 7, startDate: "20261212", endDate: "20261218" },
      { days: 7, startDate: "20261205", endDate: "20261211" },
      { days: 7, startDate: "20261128", endDate: "20261204" },
    ]);
    expect(appels).toContainEqual(["queryDailyHealthData", { days: 7, metric: "heartRate" }]);
    expect(appels).toContainEqual(["queryEvoLab", { section: "recovery" }]);
    expect(bilan.autres).toHaveLength(3);
  });
});
