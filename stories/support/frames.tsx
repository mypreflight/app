import type { Decorator } from "@storybook/react-vite";
import React from "react";
import { expect } from "storybook/test";

export const CARD_WIDTHS = {
  phone: 366,
  laptop: 420,
  desktop: 724,
} as const;

export function atWidth(width: number): Decorator {
  return (Story) => (
    <div style={{ width, maxWidth: "100%" }}>
      <Story />
    </div>
  );
}

const PHONE_PAGE_PADDING = 12;

export function onPhonePage(cardWidth: number): Decorator {
  return (Story) => (
    <div
      data-phone-page={true}
      className="overflow-x-auto"
      style={{ width: cardWidth + 2 * PHONE_PAGE_PADDING, maxWidth: "100%", padding: PHONE_PAGE_PADDING }}
    >
      <div className="@container">
        <Story />
      </div>
    </div>
  );
}

export async function expectPhonePageFits(canvasElement: HTMLElement) {
  const page = canvasElement.querySelector<HTMLElement>("[data-phone-page]");

  await expect(page).not.toBeNull();
  await expect(page?.scrollWidth).toBe(page?.clientWidth);
}

export const onCard: Decorator = (Story) => (
  <div className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
    <Story />
  </div>
);
