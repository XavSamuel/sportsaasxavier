import type { Viewport } from "next";
import type { ReactNode } from "react";
import { COULEURS_SECTION, Section } from "@/composants/section";

export const viewport: Viewport = { themeColor: COULEURS_SECTION.sante };

export default function CadreSante({ children }: { children: ReactNode }) {
  return <Section nom="sante">{children}</Section>;
}
