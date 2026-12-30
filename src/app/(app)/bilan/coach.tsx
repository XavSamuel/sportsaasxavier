import Link from "next/link";
import { Chiffre, Jauge } from "@/composants/base";
import { IconeAlerte, IconeCoche } from "@/composants/icones";
import type { AvisCoach, Conseil } from "@/domaines/conseils/conseils";
import { lireConseils } from "@/domaines/conseils/donnees";
import type { Seance } from "@/domaines/entrainements/seance";
import { TONS_SPORT } from "@/domaines/entrainements/sports";
import { dateCourte } from "@/lib/dates";
import { noterPanne } from "@/lib/donnees";
import { BoutonPause } from "./pause";

const TONS = {
  attention: { nom: "À surveiller", fond: "fond-marine", icone: <IconeAlerte /> },
  bravo: { nom: "Bravo", fond: "fond-creme", icone: <IconeCoche taille={14} /> },
  repere: { nom: "Repère", fond: "fond-creme", icone: null },
} as const;

/** Les chiffres de la semaine qui comptent, comparés à d'habitude. Sans IA. */
export async function Coach({ seances, aujourdhui }: { seances: Seance[]; aujourdhui: string }) {
  let avis: AvisCoach;
  let relecture: boolean;
  try {
    ({ avis, relecture } = await lireConseils(seances, aujourdhui));
  } catch (e) {
    await noterPanne("Coach", e);
    return <p className="note large">Ton coach ne répond pas. Réessaie dans un instant.</p>;
  }
  return (
    <section className="carte carte--pleine large">
      <div className="bandeau fond-orange">
        <h2>Ton coach</h2>
      </div>
      {avis.etat === "conseils" ? (
        <Constats conseils={avis.conseils} relecture={relecture} />
      ) : avis.etat === "question" ? (
        <div className="conseil">
          <Chiffre taille="l" valeur="0" unite="séance" etiquette="7 derniers jours" />
          <h3 className="question">C’était voulu ?</h3>
          <BoutonPause />
          <Link href={avis.action.href} className="bouton bouton--second">Non, {avis.action.nom.replace("+ ", "").toLowerCase()}</Link>
        </div>
      ) : (
        <div className="conseil">
          <strong>En pause{avis.fin ? ` jusqu’au ${dateCourte(avis.fin)}` : ""}</strong>
          <p className="discret">
            {avis.fin ? "Je reviens après." : "Je reviens à ta prochaine séance."}
          </p>
          {avis.declaree ? <BoutonPause declaree={avis.declaree} /> : null}
        </div>
      )}
    </section>
  );
}

function Constats({ conseils, relecture }: { conseils: Conseil[]; relecture: boolean }) {
  return (
    <>
      <ul className="conseils">
        {conseils.map((c) => (
          <li key={c.sujet} className="conseil">
            <div className="conseil-tete">
              <Chiffre taille="l" valeur={c.valeur} unite={c.unite} etiquette={c.etiquette} />
              <span className={`pastille conseil-ecart ${TONS[c.ton].fond}`}>
                {TONS[c.ton].icone}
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
                <Jauge part={b.part} ton={b.sport ? TONS_SPORT[b.sport] : i === 0 ? "valeur" : "repere"} />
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
          <ul className="legende">
            {[TONS.attention, TONS.bravo].map(({ nom, fond, icone }) => (
              <li key={nom}>
                <span aria-hidden="true" className={`conseil-signe ${fond}`}>{icone}</span>
                {nom}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
}
