import { expect, waitFor } from "storybook/test";
import { phonePageOverflow } from "./frames";

const GLOBE_RISE_TIMEOUT_MS = 8000;
const GLOBE_INTRO_MS = 5000;

export async function waitForGlobeToRise(canvasElement: HTMLElement) {
  await waitFor(() => expect(canvasElement.querySelector('[data-globe-part="cell"]')).toHaveStyle({ opacity: "1" }), {
    timeout: GLOBE_RISE_TIMEOUT_MS,
  });
}

export async function expectParkedLabelOutOfLayout(canvasElement: HTMLElement) {
  const label = canvasElement.querySelector(".map-aircraft-label--parked");

  await expect(label).not.toBeNull();
  await expect(label?.getClientRects()).toHaveLength(0);
}

function widestOverflowDuring(canvasElement: HTMLElement, durationMs: number): Promise<number> {
  return new Promise((resolve) => {
    const start = performance.now();
    let widest = 0;
    const sample = (now: number) => {
      widest = Math.max(widest, phonePageOverflow(canvasElement));
      if (now - start < durationMs) window.requestAnimationFrame(sample);
      else resolve(widest);
    };
    window.requestAnimationFrame(sample);
  });
}

export async function expectPhonePageFitsThroughIntro(canvasElement: HTMLElement) {
  await expect(await widestOverflowDuring(canvasElement, GLOBE_INTRO_MS)).toBe(0);
}
