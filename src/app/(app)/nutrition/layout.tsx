import type { Viewport } from "next";
import type { ReactNode } from "react";
import { COULEURS_SECTION, Section } from "@/composants/section";

export const viewport: Viewport = { themeColor: COULEURS_SECTION.nutrition };

export default function CadreNutrition({ children }: { children: ReactNode }) {
  return <Section nom="nutrition">{children}</Section>;
}
