"use client";

import { useEffect } from "react";

/**
 * Anime ce qui change après un geste, sur tous les écrans : ce qui arrive monte,
 * ce qui reste glisse à sa nouvelle place, un chiffre ou un choix qui change bat. Un nouvel
 * écran n'a donc rien à faire. `data-mouvement="non"` en écarte une zone.
 *
 * Les entrées d'écran et le toucher sont en CSS (mouvement.css).
 */
const ZONES = ".ecran-corps, .connexion, .direct-detail";
const SUIVIS = ".ecran-corps > *, .connexion > *, .carte > *, .pile > *, .champ > *, .puces > *, .carte";
/** Leur place dépend du défilement, ou leur chiffre change tout seul. */
const A_PART = '.repos, [role="timer"], [data-mouvement="non"]';
const CHIFFRES = "output, .chiffre, .ligne-textes[aria-live]";
/** Au-delà, le changement ne vient plus du geste (synchro en arrière-plan). */
const DELAI_MS = 15_000;
const COURBE = "cubic-bezier(0.22, 1, 0.36, 1)";

/** Un bloc qui part de loin passerait par-dessus les autres : il fait la fin du trajet. */
const TRAJET_MAX = 72;
const borner = (ecart: number) => Math.max(-TRAJET_MAX, Math.min(TRAJET_MAX, ecart));

type Place = { parent: Element; haut: number; gauche: number };

export function Reactions() {
  useEffect(() => {
    let places = new Map<Element, Place>();
    let geste = -Infinity;
    const calme = matchMedia("(prefers-reduced-motion: reduce)");

    // La place se mesure dans le parent : un bloc qui glisse n'entraîne pas deux fois son contenu.
    function mesurer() {
      places = new Map();
      for (const e of document.querySelectorAll<HTMLElement>(SUIVIS)) {
        if (!e.parentElement || !e.offsetParent || e.closest(A_PART)) continue;
        const r = e.getBoundingClientRect();
        const p = e.parentElement.getBoundingClientRect();
        places.set(e, { parent: e.parentElement, haut: r.top - p.top, gauche: r.left - p.left });
      }
    }

    function noterGeste() {
      geste = performance.now();
      mesurer();
    }

    function entrer(e: Element) {
      if (e.getAnimations().length > 0) return; // mouvement.css s'en occupe déjà
      e.animate(calme.matches ? [{ opacity: 0 }, {}] : [{ opacity: 0.3, transform: "translateY(10px)" }, {}], {
        duration: 200,
        easing: COURBE,
      });
    }

    function battre(e: Element) {
      if (calme.matches) return;
      e.animate([{ transform: `scale(${1 + Math.min(0.12, 12 / e.clientWidth)})` }, {}], { duration: 220, easing: COURBE });
    }

    function glisser(avant: Map<Element, Place>) {
      if (calme.matches) return;
      for (const [e, { parent, haut, gauche }] of avant) {
        const maintenant = places.get(e);
        if (!maintenant || maintenant.parent !== parent) continue;
        const dy = haut - maintenant.haut;
        const dx = gauche - maintenant.gauche;
        if (Math.abs(dy) < 4 && Math.abs(dx) < 4) continue;
        e.animate([{ transform: `translate(${borner(dx)}px, ${borner(dy)}px)` }, {}], { duration: 260, easing: COURBE });
      }
    }

    const observateur = new MutationObserver((changements) => {
      if (performance.now() - geste > DELAI_MS) return;
      const arrives = new Set<Element>();
      const changes = new Set<Element>();
      for (const { type, target, addedNodes, removedNodes } of changements) {
        const parent = target instanceof Element ? target : target.parentElement;
        const zone = parent?.closest(ZONES);
        if (!parent || !zone || parent.closest(A_PART)) continue;
        // La fin d'un chargement n'est pas une réaction à un geste.
        if ([...removedNodes].some((n) => n instanceof Element && n.matches(".attente"))) continue;
        if (type === "attributes") {
          changes.add(parent);
          continue;
        }
        for (const n of addedNodes) if (n instanceof HTMLElement && n.isConnected && !n.closest(A_PART)) arrives.add(n);
        const texte = type === "characterData" || [...addedNodes].some((n) => n.nodeType === Node.TEXT_NODE);
        const chiffre = texte && parent.closest(CHIFFRES);
        if (chiffre) changes.add(chiffre);
      }
      if (arrives.size === 0 && changes.size === 0 && !changements.some((c) => c.removedNodes.length > 0)) return;
      const avant = places;
      mesurer();
      glisser(avant);
      const dansUnArrive = (e: Element) => {
        for (let p = e.parentElement; p; p = p.parentElement) if (arrives.has(p)) return true;
        return false;
      };
      for (const e of arrives) if (!dansUnArrive(e)) entrer(e);
      for (const e of changes) if (!arrives.has(e) && !dansUnArrive(e)) battre(e);
    });

    observateur.observe(document.body, { childList: true, subtree: true, characterData: true, attributeFilter: ["aria-pressed"] });
    // Un choix unique est un vrai bouton radio : son dessin est l'élément suivant.
    function choisir({ target }: Event) {
      const dessin = target instanceof HTMLInputElement && target.type === "radio" && target.nextElementSibling;
      if (dessin) battre(dessin);
    }
    document.addEventListener("change", choisir);
    const gestes = ["pointerdown", "keydown", "submit"] as const;
    for (const g of gestes) document.addEventListener(g, noterGeste, { capture: true, passive: true });
    return () => {
      observateur.disconnect();
      document.removeEventListener("change", choisir);
      for (const g of gestes) document.removeEventListener(g, noterGeste, { capture: true });
    };
  }, []);
  return null;
}
