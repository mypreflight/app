import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { AirportDataHistory } from "~/features/airport/components/History/AirportDataHistory";
import { OsmPullFailureReason, OsmResource } from "~/features/airport/model/airport.model";
import {
  type AirportDataChange,
  DataChangeKind,
  type DataRecordChange,
  DataRecordOutcome,
} from "~/features/airport/model/dataChange.model";
import { GroundSection } from "~/features/ground-detail/model/groundDetail.model";
import { atWidth } from "../../support/frames";

const alice = { id: "721ab705-8608-4386-86b4-2f391a3655a7", name: "Alice Doe" };

function record(changes: Partial<DataRecordChange>): DataRecordChange {
  return {
    resource: OsmResource.Runway,
    section: null,
    label: null,
    outcome: DataRecordOutcome.Updated,
    fields: [],
    ...changes,
  };
}

function change(id: string, changes: Partial<AirportDataChange>): AirportDataChange {
  return {
    id,
    kind: DataChangeKind.Edited,
    changedAt: "2026-12-23T12:50:00.000Z",
    changedBy: alice,
    readerVersion: null,
    failure: null,
    records: [],
    ...changes,
  };
}

const importedStands = Array.from({ length: 48 }, (_, index) =>
  record({
    resource: OsmResource.ParkingPosition,
    label: String(101 + index),
    outcome: DataRecordOutcome.Added,
  }),
);

const correction = change("correction", {
  records: [record({ resource: OsmResource.GroundDetail, section: GroundSection.Windsocks })],
});

const groundDetail = change("ground-detail", {
  kind: DataChangeKind.GroundDetailImport,
  changedAt: "2026-12-23T12:32:00.000Z",
  readerVersion: "2.1.0",
  records: [record({ resource: OsmResource.GroundDetail })],
});

const review = change("review", {
  kind: DataChangeKind.OsmReview,
  changedAt: "2026-12-10T15:20:00.000Z",
  readerVersion: "2.0.0",
  records: [
    record({
      label: "11",
      fields: [
        { field: "length", before: 2780, after: 2800 },
        { field: "coordinates", before: null, after: null },
      ],
    }),
    ...importedStands,
    record({ resource: OsmResource.Gate, label: "11", outcome: DataRecordOutcome.Failed }),
    record({
      resource: OsmResource.Airport,
      fields: [{ field: "dataQuality", before: "low", after: "flagship" }],
    }),
  ],
});

const proposal = change("proposal", {
  kind: DataChangeKind.GsxProposal,
  changedAt: "2026-12-08T17:40:00.000Z",
  records: [
    record({
      resource: OsmResource.ParkingPosition,
      label: "101",
      fields: [{ field: "maxWingspan", before: null, after: 65 }],
    }),
  ],
});

const crewProposal = change("crew-proposal", {
  kind: DataChangeKind.CrewProposal,
  changedAt: "2026-12-07T08:05:00.000Z",
  records: [
    record({
      resource: OsmResource.Terminal,
      label: "T1",
      fields: [{ field: "averageTaxiTime", before: 12, after: 9 }],
    }),
  ],
});

const nothingNew = change("nothing-new", {
  kind: DataChangeKind.OsmReview,
  changedAt: "2026-12-05T10:00:00.000Z",
  readerVersion: "2.0.0",
});

const olderImport = change("older-import", {
  kind: DataChangeKind.OsmImport,
  changedAt: "2026-12-04T09:20:00.000Z",
  changedBy: null,
  records: [record({ label: "11", outcome: DataRecordOutcome.Added })],
});

const newCount = change("new-count", {
  changedAt: "2026-12-25T21:40:00.000Z",
  records: [
    record({
      resource: OsmResource.Airport,
      fields: [
        { field: "aerodromeType", before: null, after: "international_hub" },
        { field: "annualPassengers", before: 61564957, after: 63100559 },
        { field: "annualPassengersYear", before: 2024, after: 2025 },
        { field: "annualPassengersSource", before: "Wikidata", after: "Eurostat" },
      ],
    }),
  ],
});

const failedImport = change("failed-import", {
  kind: DataChangeKind.OsmImport,
  changedAt: "2026-12-04T09:14:00.000Z",
  changedBy: null,
  failure: OsmPullFailureReason.Unavailable,
});

const created = change("created", {
  kind: DataChangeKind.CreatedFromSkylink,
  changedAt: "2026-12-04T09:13:00.000Z",
  records: [record({ resource: OsmResource.Airport, outcome: DataRecordOutcome.Added })],
});

const meta = {
  title: "Operations/Airports/Data history",
  component: AirportDataHistory,
  decorators: [atWidth(880)],
  args: {
    changes: [correction, groundDetail, review, proposal, crewProposal, nothingNew, olderImport, failedImport, created],
    onRetry: fn(),
  },
  argTypes: { changes: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "The History tab of an airport's page, for Operations: every change to the airport's own data, latest first, with who made it and, for an import, the version of the importer that read OpenStreetMap. A change that touched several records or fields opens to list them.",
      },
    },
  },
} satisfies Meta<typeof AirportDataHistory>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EveryKind: Story = {
  parameters: { docs: { description: { story: "One of each: from the airport's start, at the bottom, to today." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByRole("listitem")).toHaveLength(9);
    await expect(canvas.getByText("Importer 2.1.0")).toBeVisible();
    await expect(canvas.getByText("Importer version not recorded")).toBeVisible();
    await expect(canvas.getByText("OpenStreetMap could not be reached")).toBeVisible();
    await expect(canvas.getByText("Nothing new was found")).toBeVisible();
  },
};

export const Opened: Story = {
  args: { changes: [review, created] },
  parameters: {
    docs: {
      description: {
        story:
          "An import opened: the fields it changed with their values before and after, then the records it added by name, the first 40 of them.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const toggle = canvas.getByRole("button", { name: /OpenStreetMap import, reviewed/ });
    await expect(toggle).toHaveTextContent("48 parking stands added");
    await userEvent.click(toggle);

    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByText("2,800")).toBeVisible();
    await expect(canvas.getByText("Changed")).toBeVisible();
    await expect(canvas.getByText(/and 8 more/)).toBeVisible();
    await expect(canvas.getByText("Gate not written")).toBeVisible();
  },
};

export const TypeAndPassengers: Story = {
  args: { changes: [newCount] },
  parameters: {
    docs: { description: { story: "Operations gave the airport a type and a newer passenger count by hand." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: /Edited by hand/ }));

    await expect(canvas.getByText("International hub")).toBeVisible();
    await expect(canvas.getByText("63,100,559")).toBeVisible();
    await expect(canvas.getByText("2025")).toBeVisible();
    await expect(canvas.getByText("Passenger count source")).toBeVisible();
  },
};

export const OnAPhone: Story = {
  args: { changes: [groundDetail, review, failedImport] },
  decorators: [atWidth(340)],
  parameters: { docs: { description: { story: "The date, author and importer move under the change." } } },
};

export const Empty: Story = {
  args: { changes: [] },
  parameters: {
    docs: { description: { story: "Nothing has changed since the history is kept; what came before isn't in it." } },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("No changes yet")).toBeVisible();
  },
};

export const Failed: Story = {
  args: { changes: null },
  parameters: { docs: { description: { story: "The API didn't answer." } } },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Try again" }));
    await expect(args.onRetry).toHaveBeenCalled();
  },
};
