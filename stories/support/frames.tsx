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
      className="relative overflow-x-auto"
      style={{ width: cardWidth + 2 * PHONE_PAGE_PADDING, maxWidth: "100%", padding: PHONE_PAGE_PADDING }}
    >
      <div className="@container">
        <Story />
      </div>
    </div>
  );
}

export function phonePageOverflow(canvasElement: HTMLElement): number {
  const page = canvasElement.querySelector<HTMLElement>("[data-phone-page]");
  if (page === null) throw new Error("The story is not framed on a phone page");

  return page.scrollWidth - page.clientWidth;
}

export async function expectPhonePageFits(canvasElement: HTMLElement) {
  await expect(phonePageOverflow(canvasElement)).toBe(0);
}

export const onCard: Decorator = (Story) => (
  <div className="rounded-2xl border border-gray-200 bg-white p-3 dark:border-gray-800 dark:bg-gray-900">
    <Story />
  </div>
);
