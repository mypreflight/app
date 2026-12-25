import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { AirportImportCell } from "~/features/airport/components/Table/AirportImportCell";
import { OsmPullFailureReason } from "~/features/airport/model/airport.model";
import { atWidth, onCard } from "../../../support/frames";

const osmUpdateFailure = { reason: OsmPullFailureReason.Unavailable, failedAt: "2026-12-03T09:00:00.000Z" };

const meta = {
  title: "Operations/Airports/Airport table/Import",
  component: AirportImportCell,
  decorators: [atWidth(240), onCard],
  args: { airport: { awaitsOsmUpdate: false, osmUpdateFailure: null } },
  argTypes: { airport: { control: false } },
  parameters: {
    docs: { description: { component: "Where the background read of OpenStreetMap stands for an airport." } },
  },
} satisfies Meta<typeof AirportImportCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NothingWaiting: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByText("Reading OpenStreetMap")).toBeNull();
    await expect(canvas.queryByText("Last tried")).toBeNull();
  },
};

export const Importing: Story = {
  args: { airport: { awaitsOsmUpdate: true, osmUpdateFailure: null } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Reading OpenStreetMap")).toBeVisible();
  },
};

export const TryingAgain: Story = {
  args: { airport: { awaitsOsmUpdate: true, osmUpdateFailure } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("OpenStreetMap was unavailable")).toBeVisible();
  },
};

export const Failed: Story = {
  args: { airport: { awaitsOsmUpdate: false, osmUpdateFailure } },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Last tried")).toBeVisible();
    await expect(canvas.getByText(/^03DEC/)).toBeVisible();
  },
};
