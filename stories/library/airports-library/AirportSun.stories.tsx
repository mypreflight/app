import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AirportSun } from "~/features/airport/components/Info/AirportSun";
import { atWidth } from "../../support/frames";

const warsaw = { timezone: "Europe/Warsaw", location: { latitude: 52.1657, longitude: 20.9671 } };

const meta = {
  title: "Library/Airports library/Sun",
  component: AirportSun,
  args: { airport: warsaw, now: Date.UTC(2026, 11, 26, 15, 6) },
  decorators: [atWidth(504)],
  parameters: {
    docs: {
      description: {
        component: "Today's sun at the airport, worked out in the browser and shown in the airport's local time.",
      },
    },
  },
} satisfies Meta<typeof AirportSun>;

export default meta;
type Story = StoryObj<typeof meta>;

function facts(canvasElement: HTMLElement): (string | null)[] {
  return [...canvasElement.querySelectorAll("p")].map((line) => line.textContent);
}

/** The sun is worked out here. For this day sunrise-sunset.org has 07:44:31 and 15:28:46, less than a minute away. */
export const Default: Story = {
  play: async ({ canvasElement }) => {
    await expect(facts(canvasElement)).toEqual(["Sunrise", "07:45", "Sunset", "15:28"]);
  },
};

const tromso = { ...warsaw, timezone: "Europe/Oslo", location: { latitude: 69.6833, longitude: 18.9189 } };

export const PolarNight: Story = {
  args: { airport: tromso },
  play: async ({ canvasElement }) => {
    await expect(facts(canvasElement)).toEqual(["Sun", "Down all day"]);
  },
};

export const MidnightSun: Story = {
  args: { airport: tromso, now: Date.UTC(2026, 5, 21, 10) },
  play: async ({ canvasElement }) => {
    await expect(facts(canvasElement)).toEqual(["Sun", "Up all day"]);
  },
};

/** On the day the midnight sun begins or ends, the sun does only one of the two. */
export const SetsWithoutRising: Story = {
  args: {
    airport: { ...warsaw, timezone: "Europe/Helsinki", location: { latitude: 67.701, longitude: 24.8468 } },
    now: Date.UTC(2026, 6, 16, 10),
  },
  play: async ({ canvasElement }) => {
    await expect(facts(canvasElement)).toContain("None today");
  },
};

/** A browser older than the airport's time zone shows no times rather than failing. */
export const UnknownTimezone: Story = {
  args: { airport: { ...warsaw, timezone: "Europe/Nowhere" } },
  play: async ({ canvasElement }) => {
    await expect(facts(canvasElement)).toEqual([]);
  },
};
