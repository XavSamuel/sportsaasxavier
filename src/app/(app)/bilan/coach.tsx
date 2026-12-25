import Link from "next/link";
import type { Conseil } from "@/domaines/conseils/conseils";
import { lireConseils } from "@/domaines/conseils/donnees";
import type { Seance } from "@/domaines/entrainements/seance";

const TONS = {
  attention: { nom: "À surveiller", fond: "fond-orange" },
  bravo: { nom: "Bravo", fond: "fond-moutarde" },
  repere: { nom: "À savoir", fond: "fond-creme" },
} as const;

/** Les conseils de la semaine : des calculs sur les vraies séances, sans IA. */
export async function Coach({ seances, aujourdhui }: { seances: Seance[]; aujourdhui: string }) {
  let conseils: Conseil[];
  let relecture: boolean;
  try {
    ({ conseils, relecture } = await lireConseils(seances, aujourdhui));
  } catch (e) {
    console.error("Coach :", e);
    return <p className="note large">Ton coach ne répond pas. Réessaie dans un instant.</p>;
  }
  return (
    <section className="carte carte--pleine large">
      <div className="bandeau fond-orange">
        <h2>Ton coach</h2>
        {conseils.length > 0 ? (
          <span>{conseils.length > 1 ? `${conseils.length} conseils` : "1 conseil"}</span>
        ) : null}
      </div>
      {conseils.length > 0 ? (
        <ol className="conseils">
          {conseils.map((c) => (
            <li key={c.sujet} className="conseil">
              <span className={`pastille ${TONS[c.ton].fond}`}>{TONS[c.ton].nom}</span>
              <h3>{c.titre}</h3>
              <p>{c.texte}</p>
              <p className="discret">{c.preuve}</p>
              <Link href={c.action.href} className="lien">{c.action.nom}</Link>
            </li>
          ))}
        </ol>
      ) : (
        <p className="carte-corps">
          Pas encore assez de séances pour te conseiller sans deviner. Il me faut environ 5 semaines d’entraînement.
        </p>
      )}
      {relecture ? (
        <p className="conseil discret">
          Je relis encore la fréquence cardiaque de tes anciennes séances. Le conseil sur l’intensité viendra après une ou deux synchros.
        </p>
      ) : null}
    </section>
  );
}
