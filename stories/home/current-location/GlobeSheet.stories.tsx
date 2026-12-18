import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, userEvent, within } from "storybook/test";
import { CurrentLocationHero } from "~/features/flight/components/Dashboard/Main/Hero/CurrentLocationHero";
import {
  groundStopAfterFlight,
  newYorkLayout,
  newYorkLayoutWithoutStand,
  travelAfterFlight,
} from "../../fixtures/groundStops";
import { CARD_WIDTHS } from "../../support/frames";
import { dialogClosed, openedDialog } from "../../support/modal";

async function openGlobe(canvasElement: HTMLElement) {
  await userEvent.click(await within(canvasElement).findByRole("button", { name: "Open the globe" }));

  return openedDialog(canvasElement, "Globe");
}

const meta = {
  title: "Home/Current location/Globe",
  component: CurrentLocationHero,
  decorators: [
    (Story) => (
      <div className="@container" style={{ width: CARD_WIDTHS.phone }}>
        <Story />
      </div>
    ),
  ],
  args: {
    groundStop: groundStopAfterFlight(),
    layout: newYorkLayout,
    latestTravel: travelAfterFlight(),
    travelFlightNumber: "DLH400",
    onTravelCreated: () => undefined,
  },
  parameters: {
    docs: {
      description: {
        component: `
On a phone the Current location card shows the globe as an orb, too small for its buttons. Tapping the orb grows it
into this sheet: the globe at rest, larger, with the globe, stand and replay buttons under it, the airport and the
arrival, and the map credits. The stand view dives to the aircraft at its stand, or to the airport when it has none;
Replay flies the arrival again. Closing folds the sheet back into the orb.
`,
      },
    },
  },
} satisfies Meta<typeof CurrentLocationHero>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Opened: Story = {
  parameters: {
    docs: { description: { story: "Tapping the orb opens the sheet on the globe view, with the stand to dive to." } },
  },
  play: async ({ canvasElement }) => {
    const sheet = await openGlobe(canvasElement);

    await expect(sheet.getByRole("button", { name: "Show the globe" })).toHaveAttribute("aria-pressed", "true");
    await expect(sheet.getByRole("button", { name: "Show stand A2B" })).toHaveAttribute("aria-pressed", "false");
    await expect(sheet.getByRole("button", { name: "Replay the arrival" })).toBeVisible();
    await expect(sheet.getByText("New York JFK", { exact: false })).toBeVisible();
    await expect(sheet.getByText(/OpenStreetMap/)).toBeVisible();
  },
};

export const StandView: Story = {
  parameters: {
    docs: {
      description: { story: "The stand button dives to the aircraft at stand A2B, and is pressed while there." },
    },
  },
  play: async ({ canvasElement }) => {
    const sheet = await openGlobe(canvasElement);
    await userEvent.click(sheet.getByRole("button", { name: "Show stand A2B" }));

    await expect(sheet.getByRole("button", { name: "Show stand A2B" })).toHaveAttribute("aria-pressed", "true");
    await expect(sheet.getByRole("button", { name: "Show the globe" })).toHaveAttribute("aria-pressed", "false");
  },
};

export const WithoutAStand: Story = {
  args: { layout: newYorkLayoutWithoutStand },
  parameters: {
    docs: { description: { story: "The flight closed without an arrival stand, so the button dives to JFK instead." } },
  },
  play: async ({ canvasElement }) => {
    const sheet = await openGlobe(canvasElement);

    await expect(sheet.getByRole("button", { name: "Show JFK" })).toHaveTextContent("JFK");
  },
};

export const Closed: Story = {
  parameters: { docs: { description: { story: "Escape folds the sheet back into the orb." } } },
  play: async ({ canvasElement }) => {
    await openGlobe(canvasElement);
    await userEvent.keyboard("{Escape}");

    await dialogClosed(canvasElement);
    await expect(within(canvasElement).getByRole("button", { name: "Open the globe" })).toBeInTheDocument();
  },
};
