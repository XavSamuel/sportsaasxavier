import { describe, expect, it } from "vitest";
import { allure, ecart, heuresLongues, heuresMinutes, mesures, minutesSecondes, pourcentage } from "@/lib/formats";

describe("formats", () => {
  it("écrit les durées", () => {
    expect(heuresMinutes(8100)).toBe("2:15");
    expect(heuresMinutes(3599)).toBe("1:00");
    expect(minutesSecondes(72)).toBe("1:12");
    expect(minutesSecondes(-5)).toBe("0:00");
    expect(heuresLongues(432)).toBe("7 h 12");
  });

  it("calcule l'allure par km", () => {
    expect(allure(3720, 9800)).toBe("6:20");
    expect(allure(600, 0)).toBe("–");
  });

  it("compte la nage en mètres et par 100 m", () => {
    expect(mesures("natation", 100, 50)).toMatchObject({ distance: "50", unite: "m", allure: "3:20", uniteAllure: "/100 m" });
    expect(mesures("trail", 342, 1000)).toMatchObject({ distance: "1", unite: "km", allure: "5:42", uniteAllure: "/km" });
  });

  it("borne les pourcentages et signe les écarts", () => {
    expect(pourcentage(200, 100)).toBe(100);
    expect(pourcentage(10, 0)).toBe(0);
    expect(ecart(4)).toBe("+4");
    expect(ecart(-1)).toBe("−1");
  });
});
