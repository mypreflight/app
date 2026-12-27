import type { ThemeMode } from "flowbite-react";

export const ETOPS_REACH_OPACITY: Record<ThemeMode, number> = { light: 0.35, dark: 0.08, auto: 0.35 };

export function routeLineColor(mode: ThemeMode): string {
  return mode === "dark" ? "#a5b4fc" : "#4f46e5";
}

export function etopsLineColor(mode: ThemeMode): string {
  return mode === "dark" ? "#7cabcc" : "#0369a1";
}

export function etopsReachColor(mode: ThemeMode): string {
  return mode === "dark" ? "#7cabcc" : "#ffffff";
}

/** What keeps a line or a dot apart from whatever is drawn under it. */
export function casingColor(mode: ThemeMode): string {
  return mode === "dark" ? "#0b0e14" : "#ffffff";
}
