import { beforeAll, describe, expect, it } from "vitest";
import { creerJeton, egalSur, lireJeton } from "@/lib/acces/jeton";
import { codeCorrect, creerJetonSession, sessionValide } from "@/lib/acces/session";

beforeAll(() => {
  process.env.SESSION_SECRET = "s".repeat(64);
  process.env.APP_ACCESS_CODE = "mon-code";
});

describe("jetons signés", () => {
  it("relit le contenu d'un jeton valide", async () => {
    const jeton = await creerJeton({ type: "test" }, 60);
    expect(await lireJeton(jeton)).toMatchObject({ type: "test" });
  });

  it("refuse un jeton modifié", async () => {
    const jeton = await creerJeton({ type: "test" }, 60);
    const [corps, signature] = jeton.split(".");
    const autre = await creerJeton({ type: "session" }, 60);
    expect(await lireJeton(`${autre.split(".")[0]}.${signature}`)).toBeNull();
    expect(await lireJeton(`${corps}.${"0".repeat(64)}`)).toBeNull();
  });

  it("refuse un jeton expiré", async () => {
    const jeton = await creerJeton({ type: "test" }, 60, Date.now() - 120_000);
    expect(await lireJeton(jeton)).toBeNull();
  });

  it("refuse un jeton vide ou mal formé", async () => {
    expect(await lireJeton(undefined)).toBeNull();
    expect(await lireJeton("n'importe quoi")).toBeNull();
  });
});

describe("session", () => {
  it("accepte un jeton de session, refuse un autre type", async () => {
    expect(await sessionValide(await creerJetonSession())).toBe(true);
    expect(await sessionValide(await creerJeton({ usage: "defi" }, 60))).toBe(false);
  });

  it("vérifie le code d'accès", () => {
    expect(codeCorrect("mon-code")).toBe(true);
    expect(codeCorrect("  mon-code ")).toBe(true);
    expect(codeCorrect("mauvais")).toBe(false);
  });

  it("compare les chaînes sans raccourci", () => {
    expect(egalSur("abc", "abc")).toBe(true);
    expect(egalSur("abc", "abd")).toBe(false);
    expect(egalSur("abc", "abcd")).toBe(false);
  });
});
