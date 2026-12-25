import Link from "next/link";
import { Chiffre, Jauge, Legende } from "@/composants/base";
import type { Conseil } from "@/domaines/conseils/conseils";
import { lireConseils } from "@/domaines/conseils/donnees";
import type { Seance } from "@/domaines/entrainements/seance";

const TONS = {
  attention: { nom: "À surveiller", ton: "orange" },
  bravo: { nom: "Bravo", ton: "moutarde" },
  repere: { nom: "Repère", ton: "creme" },
} as const;

/** Les chiffres de la semaine qui comptent, comparés à d'habitude. Sans IA. */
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
      </div>
      <ul className="conseils">
        {conseils.map((c) => (
          <li key={c.sujet} className="conseil">
            <div className="conseil-tete">
              <Chiffre taille="l" valeur={c.valeur} unite={c.unite} etiquette={c.etiquette} />
              <span className={`pastille conseil-ecart fond-${TONS[c.ton].ton}`}>
                {c.ecart ?? TONS[c.ton].nom}
                {c.ecart ? <span className="lecteur-ecran"> ({TONS[c.ton].nom})</span> : null}
              </span>
            </div>
            {c.barres.map((b, i) => (
              <div key={b.nom} className="barre">
                <div className="barre-textes">
                  <span>{b.nom}</span>
                  <strong>{b.valeur}</strong>
                </div>
                <Jauge part={b.part} ton={i === 0 ? "orange" : i === 1 ? "bleu" : "moutarde"} />
              </div>
            ))}
            {c.action ? (
              <Link href={c.action.href} className="bouton bouton--second">{c.action.nom}</Link>
            ) : null}
          </li>
        ))}
        {conseils.length === 0 ? <li className="conseil">Pas encore assez de séances</li> : null}
        {relecture ? <li className="conseil discret">Fréquence cardiaque : calcul en cours</li> : null}
      </ul>
      {conseils.length > 0 ? (
        <div className="conseils-legende">
          <Legende entrees={Object.values(TONS)} />
        </div>
      ) : null}
    </section>
  );
}
