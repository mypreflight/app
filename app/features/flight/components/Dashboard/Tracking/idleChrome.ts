import type { CSSProperties } from "react";

export const IDLE_CHROME_TIMEOUT_MS = 15_000;

const IDLE_LIFT_MARGIN_PX = 8;

const ENGAGED_CHROME = ".floating-panel, [data-idle-chrome]:has(:focus-visible)";

const SHOWN =
  "transition-[opacity,translate] duration-[220ms] ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:duration-150";

const HIDDEN_ABOVE =
  "motion-safe:-translate-y-(--idle-lift) motion-reduce:opacity-0 transition-[opacity,translate] duration-[250ms] ease-[cubic-bezier(0.4,0,1,1)] motion-reduce:duration-150";

const HIDDEN_BELOW =
  "motion-safe:translate-y-[calc(100%+2rem)] motion-reduce:opacity-0 transition-[opacity,translate] duration-[250ms] ease-[cubic-bezier(0.4,0,1,1)] motion-reduce:duration-150";

export function isIdleChromeEngaged(): boolean {
  return document.querySelector(ENGAGED_CHROME) !== null;
}

export function idleLift(coveredHeight: number): CSSProperties {
  return { "--idle-lift": `${coveredHeight + IDLE_LIFT_MARGIN_PX}px` } as CSSProperties;
}

export function idleChromeClass(edge: "top" | "bottom", isHidden: boolean): string {
  if (!isHidden) {
    return SHOWN;
  }

  return edge === "top" ? HIDDEN_ABOVE : HIDDEN_BELOW;
}
