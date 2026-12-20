import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AirportOsmImportNotice } from "~/features/airport/components/Import/AirportOsmImportNotice";
import { airportEnrichPath } from "~/features/airport/components/Management/airportSections";
import { type ManagedAirport, OsmPullFailureReason } from "~/features/airport/model/airport.model";
import { settledAirport } from "../../fixtures/airports";
import { frankfurt } from "../../fixtures/frankfurt";
import { atWidth } from "../../support/frames";

const ENRICH_PATH = airportEnrichPath(`/airports/${frankfurt.id}/runways`);
const FAILED_AT = "2026-12-20T18:42:00.000Z";

function importing(changes: Pick<ManagedAirport, "awaitsOsmUpdate" | "osmUpdateFailure">): ManagedAirport {
  return { ...settledAirport(frankfurt), ...changes };
}

const meta = {
  title: "Operations/Airports/OpenStreetMap import",
  component: AirportOsmImportNotice,
  decorators: [atWidth(720)],
  args: {
    airport: importing({ awaitsOsmUpdate: true, osmUpdateFailure: null }),
    enrichPath: ENRICH_PATH,
  },
  argTypes: {
    airport: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Under the headline of an airport's page, for Operations, while OpenStreetMap is read for an airport created from its IATA code or by a SimBrief import, and when that read failed. The page asks the API again every 10 seconds while the import waits and reloads once it lands or fails.",
      },
    },
  },
} satisfies Meta<typeof AirportOsmImportNotice>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Importing: Story = {
  parameters: {
    docs: {
      description: {
        story: "The airport was just created and OpenStreetMap hasn't answered yet, or the import waits its turn.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Importing from OpenStreetMap")).toBeVisible();
    await expect(canvas.getByText(/appear here once they land/)).toBeVisible();
    await expect(canvas.queryByRole("link", { name: "Enrich data" })).toBeNull();
  },
};

export const Retrying: Story = {
  args: {
    airport: importing({
      awaitsOsmUpdate: true,
      osmUpdateFailure: { reason: OsmPullFailureReason.Unavailable, failedAt: FAILED_AT },
    }),
  },
  parameters: {
    docs: {
      description: {
        story:
          "OpenStreetMap couldn't be reached on the last try, started at 18:42z, and the import tries again in the background.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("OpenStreetMap could not be reached")).toBeVisible();
    await expect(canvas.getByText(/The last try failed/)).toHaveTextContent(
      "The last try failed, and the import tries again in the background. Last tried at 18:42z.",
    );
    await expect(canvas.queryByRole("link", { name: "Enrich data" })).toBeNull();
  },
};

export const GaveUpUnreachable: Story = {
  args: {
    airport: importing({
      awaitsOsmUpdate: false,
      osmUpdateFailure: { reason: OsmPullFailureReason.Unavailable, failedAt: FAILED_AT },
    }),
  },
  parameters: {
    docs: {
      description: {
        story: "OpenStreetMap couldn't be reached on any try, so the import stopped and Operations can enrich by hand.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("OpenStreetMap import failed")).toBeVisible();
    await expect(
      canvas.getByText("OpenStreetMap could not be reached on any try, so the import stopped."),
    ).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Enrich data" })).toHaveAttribute("href", ENRICH_PATH);
  },
};

export const GaveUpNotMapped: Story = {
  args: {
    airport: importing({
      awaitsOsmUpdate: false,
      osmUpdateFailure: { reason: OsmPullFailureReason.AerodromeNotFound, failedAt: FAILED_AT },
    }),
  },
  parameters: {
    docs: {
      description: {
        story: "OpenStreetMap holds no aerodrome under the airport's ICAO code, so the import stopped at once.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("OpenStreetMap holds no aerodrome under EDDF, so the import stopped.")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Enrich data" })).toBeVisible();
  },
};

export const GaveUpTooLarge: Story = {
  args: {
    airport: importing({
      awaitsOsmUpdate: false,
      osmUpdateFailure: { reason: OsmPullFailureReason.TooLarge, failedAt: FAILED_AT },
    }),
  },
  parameters: {
    docs: {
      description: {
        story: "OpenStreetMap holds more for the airport than one read can return, so the import stopped at once.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(
      canvas.getByText("OpenStreetMap holds more for EDDF than one read can return, so the import stopped."),
    ).toBeVisible();
  },
};

export const Imported: Story = {
  args: {
    airport: importing({ awaitsOsmUpdate: false, osmUpdateFailure: null }),
  },
  parameters: {
    docs: {
      description: {
        story: "The import landed, or the airport never waited for one, so the page shows no notice.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement).toHaveTextContent("");
  },
};
