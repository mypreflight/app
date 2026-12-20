import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { PinnedAirportCard } from "~/features/airport/components/Pinned/PinnedAirportCard";
import { kennedy, pinnedSnapshot } from "../../fixtures/airportsLibrary";
import { frankfurt } from "../../fixtures/frankfurt";

const meta = {
  title: "Current flight/Records/Pinned airport card",
  component: PinnedAirportCard,
  args: {
    airport: pinnedSnapshot(kennedy),
    role: { short: "ARR", full: "Destination" },
    onUnpin: fn(),
  },
  argTypes: {
    airport: { control: false },
  },
  decorators: [
    (Story) => (
      <ul className="flex">
        <Story />
      </ul>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "One pinned airport in the flight page's bottom bar, in two lines: the airport's outline, its IATA code in bold and ICAO code muted, with its role on the flight at the right end when it has one (DEP, ARR, ALTN, ETOPS, named in full for assistive technology and on hover), and the airport's whole name below, which the card grows to fit. The whole card leads to the airport in the Airports library. On hover or keyboard focus the outline gives way to the unpin button, which a touch screen always shows.",
      },
    },
  },
} satisfies Meta<typeof PinnedAirportCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnTheFlight: Story = {
  parameters: { docs: { description: { story: "New York JFK, the flight's destination." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("link", { name: `JFK, ${kennedy.name}` })).toHaveAttribute(
      "href",
      `/airports-library/${kennedy.id}`,
    );
    await expect(canvas.getByTitle("Destination")).toHaveTextContent("ARRDestination");
    await expect(canvas.getByText("KJFK")).toBeVisible();
  },
};

export const AnotherPin: Story = {
  args: { airport: pinnedSnapshot(frankfurt), role: null },
  parameters: { docs: { description: { story: "Frankfurt, pinned by the pilot and not on this flight: no role." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("link", { name: /^FRA, / })).toBeVisible();
    await expect(canvas.getByRole("listitem").querySelector("[title]:not(button)")).toBeNull();
  },
};

export const ALongName: Story = {
  args: {
    airport: { ...pinnedSnapshot(kennedy), name: "John F. Kennedy International Airport, Queens, New York" },
    role: { short: "ALTN", full: "Destination alternate" },
  },
  parameters: { docs: { description: { story: "The card grows to the whole name rather than cut it." } } },
  play: async ({ canvasElement }) => {
    const card = within(canvasElement).getByRole("listitem");
    const name = within(card).getByText("John F. Kennedy International Airport, Queens, New York");
    await expect(name.scrollWidth).toBeLessThanOrEqual(name.clientWidth);
    await expect(card.getBoundingClientRect().width).toBeGreaterThan(name.getBoundingClientRect().width);
  },
};

export const WithoutAnOutline: Story = {
  args: { airport: { ...pinnedSnapshot(kennedy), shape: null }, role: { short: "DEP", full: "Departure" } },
  parameters: { docs: { description: { story: "An airport whose outline isn't on record keeps its place." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link", { name: /^JFK, / })).toBeVisible();
  },
};

export const Unpinning: Story = {
  parameters: { docs: { description: { story: "Focusing the unpin button shows it; choosing it unpins." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const unpin = canvas.getByRole("button", { name: "Unpin JFK" });
    await expect(getComputedStyle(unpin).opacity).toBe("0");
    await userEvent.tab();
    await expect(unpin).toHaveFocus();
    await waitFor(() => expect(getComputedStyle(unpin).opacity).toBe("1"));
    await userEvent.keyboard("{Enter}");
    await expect(args.onUnpin).toHaveBeenCalled();
  },
};
