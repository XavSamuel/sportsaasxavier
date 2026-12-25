import type { Viewport } from "next";
import type { ReactNode } from "react";
import { COULEURS_SECTION, Section } from "@/composants/section";

export const viewport: Viewport = { themeColor: COULEURS_SECTION.seances };

export default function CadreSeances({ children }: { children: ReactNode }) {
  return <Section nom="seances">{children}</Section>;
}
