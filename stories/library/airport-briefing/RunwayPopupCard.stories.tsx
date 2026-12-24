import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { RunwayPopupCard } from "~/features/airport/components/Briefing/RunwayPopupCard";
import { frankfurtLayoutRunways } from "../../fixtures/airportBriefing";
import { closure } from "../../fixtures/closures";

const runway = frankfurtLayoutRunways.find(({ designator }) => designator === "25C") ?? frankfurtLayoutRunways[0];

const meta = {
  title: "Library/Airport briefing/Runway popup",
  component: RunwayPopupCard,
  decorators: [
    (Story) => (
      <div className="w-fit rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
  args: {
    runway,
    closures: [],
    hasAtis: true,
    runwaysInUse: { arrival: [runway.id], departure: [] },
    onClose: fn(),
  },
  parameters: {
    docs: {
      description: {
        component: `
What a runway end oval clicked on the airport map tells: the designator, its magnetic course, length and width; what
closes it and who says so, the ATIS or a NOTAM; what the ATIS says of it (in use for arrivals, departures or both, not
in use, or nothing when there is no ATIS); and its surface, lighting, displaced threshold and elevation where they are recorded. On the pilot's departure or
arrival airport, the actions below make it the flight's runway. The close button and Escape close it.
`,
      },
    },
  },
} satisfies Meta<typeof RunwayPopupCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InUse: Story = {
  play: async ({ canvasElement, args }) => {
    const card = within(canvasElement).getByRole("region", { name: `Runway ${runway.designator}` });
    await expect(card).toHaveFocus();
    await expect(card).toHaveTextContent(`${runway.length} × ${runway.width} m`);
    await expect(card).toHaveTextContent("In use for arrivals");
    await userEvent.keyboard("{Escape}");
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await userEvent.click(within(card).getByRole("button", { name: "Close runway details" }));
    await expect(args.onClose).toHaveBeenCalledTimes(2);
  },
};

export const WithoutAWidth: Story = {
  args: { runway: { ...runway, width: null } },
  parameters: {
    docs: { description: { story: "OpenStreetMap has no width for this runway, so only its length is given." } },
  },
  play: async ({ canvasElement }) => {
    const card = within(canvasElement).getByRole("region", { name: `Runway ${runway.designator}` });
    await expect(card).toHaveTextContent(`${runway.length} m`);
    await expect(card).not.toHaveTextContent("×");
  },
};

export const Closed: Story = {
  args: { closures: [closure("25C", "ATIS K", { text: "Runway 25 center closed" }), closure("25C", "NOTAM A2841/26")] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("region")).toHaveTextContent(
      "ClosedATIS KRunway 25 center closedNOTAM A2841/26no end statedIn use for arrivals",
    );
  },
};

export const NoAtis: Story = {
  args: {
    hasAtis: false,
    runwaysInUse: { arrival: [], departure: [] },
    actions: (
      <button type="button" className="text-sm underline">
        Set as departure runway
      </button>
    ),
  },
  parameters: {
    docs: { description: { story: "On the flight's departure airport, with no ATIS on hand." } },
  },
  play: async ({ canvasElement }) => {
    const card = within(canvasElement).getByRole("region");
    await expect(card).toHaveTextContent("No current ATIS to say whether it is in use");
    await expect(within(card).getByRole("button", { name: "Set as departure runway" })).toBeVisible();
  },
};
