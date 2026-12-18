import { expect, waitFor } from "storybook/test";

const GLOBE_RISE_TIMEOUT_MS = 8000;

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
