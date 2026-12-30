import { redirect } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { SANS_RESEAU, protegerEnvoi } from "@/lib/reseau";

type Etat = { erreur?: string; message?: string };
const champs = new FormData();

describe("envoi protégé", () => {
  it("rend la réponse du serveur", async () => {
    expect(await protegerEnvoi<Etat>(async () => ({ message: "ok" }))({}, champs)).toEqual({ message: "ok" });
  });
  it("transforme une coupure en message, sans casser l'écran", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const coupe = protegerEnvoi<Etat>(() => Promise.reject(new TypeError("Load failed")));
    expect(await coupe({}, champs)).toEqual({ erreur: SANS_RESEAU });
  });
  it("laisse passer une redirection après un envoi réussi", async () => {
    await expect(protegerEnvoi<Etat>(async () => redirect("/plan"))({}, champs)).rejects.toThrow("NEXT_REDIRECT");
  });
});
