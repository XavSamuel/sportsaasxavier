"use client";

import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent, type RefObject } from "react";

/** Assez long pour ne pas gêner le défilement, plus court que le menu d'iOS (500 ms). */
const APPUI_MS = 350;
/** Un doigt qui bouge plus que ça avant la fin de l'appui fait défiler la page. */
const TREMBLEMENT_PX = 8;
const DEPART_SOURIS_PX = 5;
/** Près du haut ou du bas (au-dessus des onglets), la page défile toute seule. */
const BORD_HAUT_PX = 90;
const BORD_BAS_PX = 150;
const VITESSE_MAX_PX = 12;
const POSE_MS = 220;

type Geste = {
  id: string;
  carte: HTMLElement;
  pointeur: number;
  souris: boolean;
  departX: number;
  departY: number;
  x: number;
  y: number;
  actif: boolean;
  cible: string | null;
  arreter: () => void;
};

/** Carte soulevée. `pose` : lâchée, elle glisse jusqu'à sa place. */
export type Tenue = { id: string; cible: string | null; pose: boolean; cadre: { x: number; y: number; l: number } };

const carteDe = (liste: HTMLElement | null, id: string) =>
  liste?.querySelector<HTMLElement>(`[data-seance="${id}"]`) ?? null;

const jourSous = (x: number, y: number) =>
  document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-jour]")?.dataset.jour ?? null;

function vitesseDefilement(y: number): number {
  const bas = window.innerHeight - BORD_BAS_PX;
  const dedans = y < BORD_HAUT_PX ? (y - BORD_HAUT_PX) / BORD_HAUT_PX : y > bas ? (y - bas) / BORD_BAS_PX : 0;
  return Math.max(-1, Math.min(1, dedans)) * VITESSE_MAX_PX;
}

/**
 * Appui long puis glisser d'une séance vers un autre jour (à la souris : glisser
 * tout de suite). `surDepot` est appelé seulement si le jour change.
 */
export function useGlisser(
  liste: RefObject<HTMLElement | null>,
  fantome: RefObject<HTMLElement | null>,
  surDepot: (id: string, date: string) => void,
) {
  const [tenue, setTenue] = useState<Tenue | null>(null);
  const geste = useRef<Geste | null>(null);
  /** Vrai après un glisser : le toucher ne doit ni défiler ni ouvrir la séance. */
  const avaler = useRef(false);
  const hauteurs = useRef(new Map<string, number>());

  useEffect(() => {
    const el = liste.current;
    if (!el) return;
    // iOS n'écoute un refus de défiler que si l'écouteur était là avant le toucher,
    // et React ne sait pas poser un écouteur `passive: false`.
    const refuser = (e: TouchEvent) => {
      if (avaler.current && e.cancelable) e.preventDefault();
    };
    el.addEventListener("touchmove", refuser, { passive: false });
    el.addEventListener("touchend", refuser, { passive: false });
    return () => {
      el.removeEventListener("touchmove", refuser);
      el.removeEventListener("touchend", refuser);
      // Écran quitté en plein geste : Next le garde en mémoire, on repart à neuf.
      geste.current?.arreter();
      geste.current = null;
      avaler.current = false;
      setTenue(null);
    };
  }, [liste]);

  // Lâchée : la carte et les jours glissent de leur ancienne place à la nouvelle.
  const posee = tenue?.pose ? tenue : null;
  useLayoutEffect(() => {
    if (!posee) return;
    const place = carteDe(liste.current, posee.id)?.getBoundingClientRect();
    const el = fantome.current;
    const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const options = { duration: calme ? 0 : POSE_MS, easing: "cubic-bezier(0.25, 1, 0.5, 1)" };
    for (const jour of liste.current?.querySelectorAll<HTMLElement>("[data-jour]") ?? []) {
      const avant = hauteurs.current.get(jour.dataset.jour!);
      const ecart = avant === undefined ? 0 : avant - jour.getBoundingClientRect().top;
      if (ecart) jour.animate([{ transform: `translateY(${ecart}px)` }, { transform: "none" }], options);
    }
    const finir = () => setTenue(null);
    if (!el || !place) {
      const t = setTimeout(finir);
      return () => clearTimeout(t);
    }
    const arrivee = `translate(${place.left - posee.cadre.x}px, ${place.top - posee.cadre.y}px)`;
    const vol = el.animate([{ transform: el.style.transform || "none" }, { transform: arrivee }], {
      ...options,
      fill: "forwards",
    });
    vol.onfinish = finir;
    return () => {
      vol.onfinish = null;
    };
  }, [posee, liste, fantome]);

  function appuyer(e: PointerEvent<HTMLElement>, id: string) {
    if (geste.current || tenue || !e.isPrimary || e.button !== 0) return;
    let image = 0;
    const g: Geste = {
      id,
      carte: e.currentTarget,
      pointeur: e.pointerId,
      souris: e.pointerType === "mouse",
      departX: e.clientX,
      departY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      actif: false,
      cible: null,
      arreter: () => {
        clearTimeout(minuterie);
        cancelAnimationFrame(image);
        window.removeEventListener("pointermove", bouger);
        window.removeEventListener("pointerup", lacher);
        window.removeEventListener("pointercancel", annuler);
        window.removeEventListener("keydown", echapper);
      },
    };

    const suivre = () => {
      if (fantome.current) {
        fantome.current.style.transform = `translate(${g.x - g.departX}px, ${g.y - g.departY}px)`;
      }
      const cible = jourSous(g.x, g.y);
      if (cible !== g.cible) {
        g.cible = cible;
        setTenue((t) => (t ? { ...t, cible } : t));
      }
    };
    const defiler = () => {
      const v = vitesseDefilement(g.y);
      if (v) {
        window.scrollBy({ top: v, behavior: "instant" });
        suivre();
      }
      image = requestAnimationFrame(defiler);
    };
    const soulever = () => {
      g.actif = true;
      avaler.current = true;
      const cadre = g.carte.getBoundingClientRect();
      g.cible = jourSous(g.x, g.y);
      setTenue({ id, cible: g.cible, pose: false, cadre: { x: cadre.left, y: cadre.top, l: cadre.width } });
      image = requestAnimationFrame(defiler);
    };
    const finir = (date: string | null) => {
      g.arreter();
      geste.current = null;
      if (!g.actif) return;
      const jours = liste.current?.querySelectorAll<HTMLElement>("[data-jour]") ?? [];
      hauteurs.current = new Map([...jours].map((j) => [j.dataset.jour!, j.getBoundingClientRect().top]));
      setTenue((t) => (t ? { ...t, cible: null, pose: true } : t));
      if (date && date !== g.carte.closest<HTMLElement>("[data-jour]")?.dataset.jour) surDepot(id, date);
    };
    function bouger(ev: globalThis.PointerEvent) {
      if (ev.pointerId !== g.pointeur) return;
      g.x = ev.clientX;
      g.y = ev.clientY;
      if (g.actif) return suivre();
      const ecart = Math.hypot(g.x - g.departX, g.y - g.departY);
      if (g.souris && ecart > DEPART_SOURIS_PX) soulever();
      else if (!g.souris && ecart > TREMBLEMENT_PX) finir(null);
    }
    function lacher(ev: globalThis.PointerEvent) {
      if (ev.pointerId !== g.pointeur) return;
      finir(g.actif ? jourSous(ev.clientX, ev.clientY) : null);
    }
    function annuler(ev: globalThis.PointerEvent) {
      if (ev.pointerId === g.pointeur) finir(null);
    }
    function echapper(ev: KeyboardEvent) {
      if (ev.key === "Escape") finir(null);
    }

    const minuterie = g.souris ? undefined : setTimeout(soulever, APPUI_MS);
    geste.current = g;
    window.addEventListener("pointermove", bouger);
    window.addEventListener("pointerup", lacher);
    window.addEventListener("pointercancel", annuler);
    window.addEventListener("keydown", echapper);
  }

  /** Nouveau toucher n'importe où dans la semaine : le glisser d'avant est oublié. */
  const oublier = () => {
    if (!geste.current) avaler.current = false;
  };

  return { tenue, appuyer, avaler, oublier };
}
