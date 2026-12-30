"use client";

import Link from "next/link";
import { startTransition, useOptimistic, useRef, useState } from "react";
import { IconePlus } from "@/composants/icones";
import { deplacable, deplacerEntree, type JourCalendrier } from "@/domaines/plans/calendrier";
import { JOURS, dateLongue } from "@/lib/dates";
import { SANS_RESEAU, siPanne } from "@/lib/reseau";
import { CarteEntree, cleEntree } from "./entree";
import { useGlisser } from "./glisser";
import { deplacerSeance, type ResultatDeplacement } from "./seance/actions";

type Bilan = ResultatDeplacement & { titre: string; date: string };

/**
 * Sept jours : l'un sous l'autre sur téléphone, en colonnes sur ordinateur.
 * Une séance pas encore faite change de jour en la gardant appuyée puis en la glissant.
 */
export function Semaine({ jours: recus, aujourdhui }: { jours: JourCalendrier[]; aujourdhui: string }) {
  const liste = useRef<HTMLOListElement>(null);
  const fantome = useRef<HTMLDivElement>(null);
  const [bilan, setBilan] = useState<Bilan | null>(null);
  // La séance est à sa nouvelle place tout de suite ; en cas d'échec, elle revient.
  const [jours, placer] = useOptimistic(recus, (etat, { id, date }: { id: string; date: string }) =>
    deplacerEntree(etat, id, date, aujourdhui),
  );
  const entrees = jours.flatMap((j) => j.entrees);

  const { tenue, appuyer, avaler, oublier } = useGlisser(liste, fantome, (id, date) => {
    const titre = entrees.find((e) => e.prevue?.id === id)?.prevue?.titre ?? "";
    setBilan(null);
    startTransition(async () => {
      placer({ id, date });
      const resultat = await siPanne(deplacerSeance(id, date), { erreur: SANS_RESEAU });
      startTransition(() => setBilan({ ...resultat, titre, date }));
    });
  });
  const soulevee = tenue ? entrees.find((e) => e.prevue?.id === tenue.id) : undefined;

  return (
    <>
      <ol
        ref={liste}
        className="cal-semaine"
        data-mouvement="non"
        onPointerDownCapture={oublier}
        onClickCapture={(e) => {
          // Le clic qui suit un glisser n'ouvre pas la séance. Au clavier, detail vaut 0.
          if (!avaler.current || e.detail === 0) return;
          e.preventDefault();
          e.stopPropagation();
        }}
      >
        {jours.map(({ date, entrees: duJour }, i) => (
          <li
            key={date}
            data-jour={date}
            className={[
              "cal-jour",
              date === aujourdhui ? "cal-jour--aujourdhui" : "",
              tenue?.cible === date ? "cal-jour--cible" : "",
            ].filter(Boolean).join(" ")}
            aria-current={date === aujourdhui ? "date" : undefined}
          >
            <div className="cal-date">
              <span>{JOURS[i].court}</span>
              <span className="chiffre chiffre--s">{Number(date.slice(8))}</span>
            </div>
            <div className="cal-contenu">
              {duJour.map((e) => {
                if (!deplacable(e)) return <CarteEntree key={cleEntree(e)} entree={e} />;
                const { id } = e.prevue!;
                const etat = tenue?.id !== id ? "" : tenue.pose ? " cal-prise--posee" : " cal-prise--partie";
                return (
                  <div
                    key={cleEntree(e)}
                    data-seance={id}
                    className={`cal-prise${etat}`}
                    onPointerDown={(ev) => appuyer(ev, id)}
                    // Le menu et le glisser du lien prendraient la place du geste.
                    onContextMenu={(ev) => {
                      if (avaler.current) ev.preventDefault();
                    }}
                    onDragStart={(ev) => ev.preventDefault()}
                  >
                    <CarteEntree entree={e} />
                  </div>
                );
              })}
              <Link
                href={`/plan/seance/nouvelle?date=${date}`}
                className="cal-ajouter"
                aria-label={`Ajouter une séance le ${dateLongue(date)}`}
              >
                <IconePlus />
                {duJour.length === 0 ? "Ajouter" : null}
              </Link>
            </div>
          </li>
        ))}
      </ol>
      {tenue && soulevee ? (
        <div
          ref={fantome}
          aria-hidden="true"
          inert
          data-mouvement="non"
          className={tenue.pose ? "cal-fantome cal-fantome--pose" : "cal-fantome"}
          style={{ left: tenue.cadre.x, top: tenue.cadre.y, width: tenue.cadre.l }}
        >
          <CarteEntree entree={soulevee} />
        </div>
      ) : null}
      {bilan ? <Resultat bilan={bilan} aujourdhui={aujourdhui} /> : null}
      {entrees.some(deplacable) ? (
        <p className="discret">Pour changer une séance de jour, garde-la appuyée et glisse-la.</p>
      ) : null}
    </>
  );
}

function Resultat({ bilan, aujourdhui }: { bilan: Bilan; aujourdhui: string }) {
  const { erreur, surMontre, titre, date } = bilan;
  if (erreur) return <p role="alert" className="erreur cal-resultat">{erreur}</p>;
  if (!surMontre) {
    return <p role="status" className="lecteur-ecran">« {titre} » est maintenant le {dateLongue(date)}.</p>;
  }
  return (
    <p role="status" className="note cal-resultat">
      « {titre} » est encore au {dateLongue(surMontre)} sur ta montre.{" "}
      {date >= aujourdhui ? "Renvoie-la avec « Sur ta montre », plus bas, puis enlève " : "Enlève "}
      l’ancienne copie dans l’app COROS.
    </p>
  );
}
