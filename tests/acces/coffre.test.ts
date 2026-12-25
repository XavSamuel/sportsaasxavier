import { beforeEach, expect, it } from "vitest";
import { chiffrer, dechiffrer } from "@/lib/acces/coffre";

beforeEach(() => {
  process.env.SESSION_SECRET = "s".repeat(64);
});

it("relit ce qu'il a chiffré, sans jamais donner deux fois la même valeur", () => {
  const valeur = chiffrer("jeton-secret");
  expect(valeur).not.toContain("jeton-secret");
  expect(chiffrer("jeton-secret")).not.toBe(valeur);
  expect(dechiffrer(valeur)).toBe("jeton-secret");
});

it("refuse une autre clé ou une valeur modifiée", () => {
  const valeur = chiffrer("jeton-secret");
  expect(() => dechiffrer(`A${valeur.slice(1)}A`)).toThrow();
  process.env.SESSION_SECRET = "t".repeat(64);
  expect(() => dechiffrer(valeur)).toThrow();
});
