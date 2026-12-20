import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AirportOsmImportBadge } from "~/features/airport/components/Import/AirportOsmImportBadge";
import { OsmPullFailureReason } from "~/features/airport/model/airport.model";

const FAILED_AT = "2026-12-20T18:42:00.000Z";

const meta = {
  title: "Operations/Airports/Import status badge",
  component: AirportOsmImportBadge,
  args: {
    airport: { awaitsOsmUpdate: true, osmUpdateFailure: null },
  },
  argTypes: {
    airport: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Beside Enrich on an airport's row in the Airports list, for Operations, while OpenStreetMap is read for an airport created from its IATA code or by a SimBrief import, and when that read failed.",
      },
    },
  },
} satisfies Meta<typeof AirportOsmImportBadge>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Importing: Story = {
  parameters: {
    docs: { description: { story: "The import waits for OpenStreetMap." } },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Importing")).toBeVisible();
  },
};

export const Retrying: Story = {
  args: {
    airport: {
      awaitsOsmUpdate: true,
      osmUpdateFailure: { reason: OsmPullFailureReason.Unavailable, failedAt: FAILED_AT },
    },
  },
  parameters: {
    docs: { description: { story: "OpenStreetMap couldn't be reached, and the import tries again." } },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Retrying import")).toBeVisible();
  },
};

export const Failed: Story = {
  args: {
    airport: {
      awaitsOsmUpdate: false,
      osmUpdateFailure: { reason: OsmPullFailureReason.AerodromeNotFound, failedAt: FAILED_AT },
    },
  },
  parameters: {
    docs: { description: { story: "The import stopped; the airport's page says why." } },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Import failed")).toBeVisible();
  },
};

export const Imported: Story = {
  args: {
    airport: { awaitsOsmUpdate: false, osmUpdateFailure: null },
  },
  parameters: {
    docs: { description: { story: "Nothing waits and nothing failed, so the row shows no badge." } },
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent("");
  },
};
