import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { WeatherReadingTile } from "~/features/airport/components/Briefing/WeatherReadingTile";
import { ReadingKind } from "~/features/airport/model/weatherReading.model";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Library/Airport briefing/Reading tile",
  component: WeatherReadingTile,
  decorators: [
    atWidth(220),
    (Story) => (
      <ul>
        <Story />
      </ul>
    ),
  ],
  args: {
    reading: {
      kind: ReadingKind.Wind,
      value: "240° 8",
      unit: "kt",
      caption: "Wind from the west-southwest",
      direction: 240,
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          "One reading of a METAR: its figure with the unit, the plain words under it and an icon. The wind's arrow points the way the wind blows, so a wind from 240° points to 060°.",
      },
    },
  },
} satisfies Meta<typeof WeatherReadingTile>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Wind: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("listitem")).toHaveTextContent("Wind from the west-southwest");
    await expect(canvasElement.querySelector("svg")?.getAttribute("style")).toContain("rotate(60deg)");
  },
};

export const Visibility: Story = {
  args: {
    reading: { kind: ReadingKind.Visibility, value: "10", unit: "km", caption: "10 km or more", direction: null },
  },
};

export const NoWeather: Story = {
  args: {
    reading: {
      kind: ReadingKind.Weather,
      value: "None reported",
      unit: null,
      caption: "No rain, snow, mist or storm",
      direction: null,
    },
  },
};
