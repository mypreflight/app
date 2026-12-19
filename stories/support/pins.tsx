import type { Decorator } from "@storybook/react-vite";
import React from "react";
import { type PinnedAirport, PinnedAirportsProvider } from "~/features/airport/hooks/usePinnedAirports";

const PINNED_AIRPORTS = "pinnedAirports";

export function pinning(airports: PinnedAirport[]): () => () => void {
  return () => {
    const stored = window.localStorage.getItem(PINNED_AIRPORTS);
    window.localStorage.setItem(PINNED_AIRPORTS, JSON.stringify(airports));

    return () => {
      if (stored === null) {
        window.localStorage.removeItem(PINNED_AIRPORTS);
      } else {
        window.localStorage.setItem(PINNED_AIRPORTS, stored);
      }
    };
  };
}

export function storedPins(): PinnedAirport[] {
  return JSON.parse(window.localStorage.getItem(PINNED_AIRPORTS) ?? "[]");
}

export const withPinnedAirports: Decorator = (Story) => (
  <PinnedAirportsProvider>
    <Story />
  </PinnedAirportsProvider>
);
