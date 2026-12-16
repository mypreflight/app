import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { EnrichAirportDataModal } from "~/features/airport/components/Enrichment/EnrichAirportDataModal";
import {
  type AirportOsmProposal,
  type AirportOsmPushResult,
  OsmChangeStatus,
  type OsmProposedChange,
  OsmPushOutcome,
  OsmResource,
} from "~/features/airport/model/airport.model";
import { MINUTE_MS } from "~/shared/lib/time";
import { frankfurt } from "../../fixtures/frankfurt";
import { withApi } from "../../support/api";
import { openedDialog } from "../../support/modal";

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

function matching(resource: OsmResource, label: string): OsmProposedChange {
  return { key: `${resource}:${label}`, resource, label, status: OsmChangeStatus.NotChanged, fields: [], requires: [] };
}

const boundary = [
  { latitude: 50.0506, longitude: 8.5233 },
  { latitude: 50.0525, longitude: 8.5652 },
  { latitude: 50.0478, longitude: 8.602 },
  { latitude: 50.0358, longitude: 8.6011 },
  { latitude: 50.0219, longitude: 8.5762 },
  { latitude: 50.0247, longitude: 8.5266 },
  { latitude: 50.0317, longitude: 8.4864 },
  { latitude: 50.0431, longitude: 8.4855 },
];

const terminal3Footprint = [
  { latitude: 50.0247, longitude: 8.5869 },
  { latitude: 50.0262, longitude: 8.5923 },
  { latitude: 50.0232, longitude: 8.5946 },
  { latitude: 50.0214, longitude: 8.5893 },
];

const changes: OsmProposedChange[] = [
  matching(OsmResource.Airport, "location"),
  {
    key: "airport:shape",
    resource: OsmResource.Airport,
    label: "shape",
    status: OsmChangeStatus.Updated,
    fields: [{ field: "shape", current: null, proposed: boundary }],
    requires: [],
  },
  ...["07C", "07L", "07R", "18", "25L", "25R"].map((designator) => matching(OsmResource.Runway, designator)),
  {
    key: "runway:25C",
    resource: OsmResource.Runway,
    label: "25C",
    status: OsmChangeStatus.Updated,
    fields: [
      { field: "elevation", current: 111, proposed: 100 },
      {
        field: "coordinates",
        current: { latitude: 50.0451, longitude: 8.58698 },
        proposed: { latitude: 50.04497, longitude: 8.58664 },
      },
    ],
    requires: [],
  },
  matching(OsmResource.Terminal, "T1"),
  matching(OsmResource.Terminal, "T2"),
  {
    key: "terminal:T3",
    resource: OsmResource.Terminal,
    label: "T3",
    status: OsmChangeStatus.Added,
    fields: [
      { field: "shortName", current: null, proposed: "T3" },
      { field: "fullName", current: null, proposed: "Terminal 3" },
      { field: "averageTaxiTime", current: null, proposed: 10 },
      { field: "operatorCodes", current: null, proposed: [] },
      { field: "text", current: null, proposed: null },
      { field: "shape", current: null, proposed: terminal3Footprint },
    ],
    requires: [],
  },
  matching(OsmResource.ParkingPosition, "B 42"),
  {
    key: "parkingPosition:H 1",
    resource: OsmResource.ParkingPosition,
    label: "H 1",
    status: OsmChangeStatus.Added,
    fields: [
      { field: "name", current: null, proposed: "H 1" },
      { field: "terminal", current: null, proposed: "T3" },
      { field: "bridge", current: null, proposed: "yes" },
      { field: "location", current: null, proposed: "gate" },
      { field: "coordinates", current: null, proposed: { latitude: 50.0236, longitude: 8.5902 } },
    ],
    requires: ["terminal:T3"],
  },
  {
    key: "parkingPosition:V 152",
    resource: OsmResource.ParkingPosition,
    label: "V 152",
    status: OsmChangeStatus.Removed,
    fields: [],
    requires: [],
  },
  matching(OsmResource.Gate, "B42"),
  {
    key: "gate:H1",
    resource: OsmResource.Gate,
    label: "H1",
    status: OsmChangeStatus.Added,
    fields: [
      { field: "name", current: null, proposed: "H1" },
      { field: "category", current: null, proposed: "schengen" },
      { field: "terminal", current: null, proposed: "T3" },
      { field: "parkingPosition", current: null, proposed: "H 1" },
      { field: "coordinates", current: null, proposed: { latitude: 50.024, longitude: 8.5898 } },
    ],
    requires: ["terminal:T3", "parkingPosition:H 1"],
  },
];

const heldProposal: AirportOsmProposal = {
  airportId: frankfurt.id,
  icaoCode: frankfurt.icaoCode,
  source: "OpenStreetMap via Overpass",
  providerName: "Flughafen Frankfurt am Main",
  pulledAt: new Date(Date.now() - 20 * MINUTE_MS).toISOString(),
  fromCache: true,
  summary: { added: 3, updated: 2, removed: 1, notChanged: 11 },
  changes,
};

const freshProposal: AirportOsmProposal = { ...heldProposal, pulledAt: new Date().toISOString(), fromCache: false };

const nothingToApply: AirportOsmProposal = {
  ...heldProposal,
  summary: { added: 0, updated: 0, removed: 0, notChanged: 11 },
  changes: changes.filter((change) => change.status === OsmChangeStatus.NotChanged),
};

const OUTCOME_OF_STATUS = {
  [OsmChangeStatus.Added]: OsmPushOutcome.Added,
  [OsmChangeStatus.Updated]: OsmPushOutcome.Updated,
  [OsmChangeStatus.Removed]: OsmPushOutcome.Removed,
  [OsmChangeStatus.NotChanged]: OsmPushOutcome.Skipped,
};

function appliedAsSelected(items: string[]): AirportOsmPushResult {
  const outcomes = items.map((key) => ({
    key,
    outcome: OUTCOME_OF_STATUS[changes.find((change) => change.key === key)?.status ?? OsmChangeStatus.NotChanged],
    reason: null,
  }));
  const count = (outcome: OsmPushOutcome) => outcomes.filter((pushed) => pushed.outcome === outcome).length;

  return {
    airportId: frankfurt.id,
    icaoCode: frankfurt.icaoCode,
    totals: {
      added: count(OsmPushOutcome.Added),
      updated: count(OsmPushOutcome.Updated),
      removed: count(OsmPushOutcome.Removed),
      skipped: count(OsmPushOutcome.Skipped),
      failed: 0,
    },
    changes: outcomes,
  };
}

const partlyApplied: AirportOsmPushResult = {
  airportId: frankfurt.id,
  icaoCode: frankfurt.icaoCode,
  totals: { added: 2, updated: 0, removed: 0, skipped: 0, failed: 1 },
  changes: [
    { key: "terminal:T3", outcome: OsmPushOutcome.Added, reason: null },
    { key: "parkingPosition:H 1", outcome: OsmPushOutcome.Added, reason: null },
    { key: "gate:H1", outcome: OsmPushOutcome.Failed, reason: "Gate H1 already exists at this airport." },
  ],
};

const pulled = fn(async (_airportId: string, refresh?: boolean) => (refresh ? freshProposal : heldProposal));
const refreshing = fn((_airportId: string, refresh?: boolean) =>
  refresh ? new Promise<never>(() => {}) : Promise.resolve(heldProposal),
);
const pullPending = fn((_airportId: string, _refresh?: boolean) => new Promise<never>(() => {}));
const unreachable = fn(async (_airportId: string, _refresh?: boolean) => {
  throw { statusCode: 502, error: "Bad Gateway", message: "OpenStreetMap provider is unavailable." };
});
const noAerodrome = fn(async (_airportId: string, _refresh?: boolean) => {
  throw { statusCode: 404, error: "Not Found", message: "Aerodrome not found." };
});
const pushed = fn(async (_airportId: string, items: string[]) => appliedAsSelected(items));
const pushedInPart = fn(async (_airportId: string, _items: string[]) => partlyApplied);
const pushPending = fn((_airportId: string, _items: string[]) => new Promise<never>(() => {}));
const pullExpired = fn(async (_airportId: string, _items: string[]) => {
  throw { statusCode: 409, error: "Conflict", message: "No OpenStreetMap pull is held for this airport." };
});

function sortedItems(call: [string, string[]] | undefined): string[] {
  return [...(call?.[1] ?? [])].sort();
}

async function readOpenStreetMap(dialog: Dialog) {
  await userEvent.click(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" }));
  await waitFor(() => expect(dialog.getByText("OpenStreetMap via Overpass")).toBeInTheDocument());
}

const meta = {
  title: "Operations/Airports/Enrich from OpenStreetMap",
  component: EnrichAirportDataModal,
  decorators: [withApi({ airportService: { pullOpenStreetMapProposal: pulled, pushOpenStreetMapProposal: pushed } })],
  args: {
    airport: frankfurt,
    close: fn(),
    onApplied: fn(),
  },
  argTypes: {
    airport: { control: false },
    close: { control: false },
    onApplied: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Enrich data in an airport's header and from Enrich on an Airports list row, for Operations. Pulling reads OpenStreetMap for the airport's ICAO code and compares it, record by record, with the airport's boundary, location, runways, terminals, stands and gates; the read writes nothing and can take up to a minute, and a pull held from the last hour is reused unless fresh data is asked for. The review lists each record OpenStreetMap would add, update or remove, with the fields beside the values held today; records that already match stay hidden unless asked for. Nothing is selected to begin with. Selecting a record also selects what it needs, such as a new gate's new terminal and stand, and unselecting one drops what needs it. Only the selected records are applied, and the confirm turns red once a removal is among them, because a removal deletes the record. The outcome lists what was written and what failed, and why.",
      },
    },
  },
} satisfies Meta<typeof EnrichAirportDataModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BeforeTheRead: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The dialog opens on what a pull compares for EDDF and reads nothing until asked. Close and Escape both close it.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await expect(dialog.getByText("EDDF")).toBeInTheDocument();
    await expect(dialog.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "Boundary",
      "Location",
      "Runways",
      "Terminals",
      "Parking stands",
      "Gates",
    ]);

    const footerClose = dialog.getAllByRole("button", { name: "Close" }).at(-1);
    await expect(footerClose).toHaveAttribute("aria-keyshortcuts", "Escape");
    await userEvent.click(footerClose as HTMLElement);
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(pulled).not.toHaveBeenCalled();
  },
};

export const Reading: Story = {
  decorators: [
    withApi({ airportService: { pullOpenStreetMapProposal: pullPending, pushOpenStreetMapProposal: pushed } }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Operations started the pull with ⌘↵ (Ctrl↵ off Apple devices) and Overpass hasn't answered. A clock counts how long it has taken, and the pull can't be started twice.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(pullPending).toHaveBeenCalledWith(frankfurt.id, false);
    await expect(await dialog.findByRole("progressbar", { name: "Reading OpenStreetMap" })).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" })).toBeDisabled();
  },
};

export const Review: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "OpenStreetMap answers from the pull held for Frankfurt: Terminal 3 with its stand H1 and gate H1 to add, the boundary and runway 25C to update, and stand V152 to remove. The eleven records that already match stay out of the way until asked for, nothing is selected yet, and a record opens to show its fields.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);

    await expect(pulled).toHaveBeenCalledWith(frankfurt.id, false);
    await expect(dialog.getByText(/listed as Flughafen Frankfurt am Main/)).toBeInTheDocument();
    await expect(dialog.getByText("from the pull already held for this airport")).toBeInTheDocument();
    await expect(dialog.getByRole("checkbox", { name: /3\s*to add/ })).not.toBeChecked();
    await expect(dialog.getByRole("checkbox", { name: /2\s*to update/ })).not.toBeChecked();
    await expect(dialog.getByRole("checkbox", { name: /1\s*to remove/ })).not.toBeChecked();
    await expect(dialog.getByText("already matching")).toBeInTheDocument();
    for (const record of ["Add gate H1", "Update runway 25C", "Remove parking stand V 152"]) {
      await expect(dialog.getByRole("checkbox", { name: record })).not.toBeChecked();
    }
    await expect(dialog.getByRole("button", { name: "Apply changes" })).toBeDisabled();
    await expect(dialog.getByText("Nothing is written until you apply.")).toBeInTheDocument();

    await expect(dialog.queryByText("07L")).not.toBeInTheDocument();
    await userEvent.click(dialog.getByRole("switch", { name: "Show matching records" }));
    await expect(dialog.getByText("07L")).toBeInTheDocument();
    await expect(dialog.queryByRole("checkbox", { name: /07L/ })).not.toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: /25C/ }));
    await expect(dialog.getByText("Elevation")).toBeInTheDocument();
    await expect(dialog.getByText(/moved/)).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("button", { name: /shape/ }));
    await expect(
      dialog.getByRole("img", { name: "Outline held today compared with the outline OpenStreetMap reports" }),
    ).toBeInTheDocument();
  },
};

export const SelectingWithDependencies: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Gate H1 serves the new stand H1 in the new Terminal 3, so ticking the gate ticks all three. Unticking Terminal 3 drops the stand and the gate with it. Ticking the to-add chip selects every addition at once.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);
    await expect(dialog.getAllByText(/Applied together with/)).toHaveLength(2);

    await userEvent.click(dialog.getByRole("checkbox", { name: "Add gate H1" }));
    await expect(dialog.getByRole("checkbox", { name: "Add terminal T3" })).toBeChecked();
    await expect(dialog.getByRole("checkbox", { name: "Add parking stand H 1" })).toBeChecked();
    await expect(dialog.getByRole("button", { name: "Apply 3 changes" })).toBeEnabled();

    await userEvent.click(dialog.getByRole("checkbox", { name: "Add terminal T3" }));
    await expect(dialog.getByRole("checkbox", { name: "Add gate H1" })).not.toBeChecked();
    await expect(dialog.getByRole("checkbox", { name: "Add parking stand H 1" })).not.toBeChecked();
    await expect(dialog.getByRole("button", { name: "Apply changes" })).toBeDisabled();

    await userEvent.click(dialog.getByRole("checkbox", { name: /to add/ }));
    await expect(dialog.getByRole("checkbox", { name: /to add/ })).toBeChecked();
    await expect(dialog.getByRole("button", { name: "Apply 3 changes" })).toBeEnabled();
    await expect(dialog.getByRole("checkbox", { name: "Update runway 25C" })).not.toBeChecked();
  },
};

export const Applying: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations apply runway 25C's new elevation and threshold, and gate H1 with the terminal and stand it needs: exactly those four records are sent, nothing else. The outcome lists each one as written, the airport's pages reload, and Done closes the dialog.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);
    await userEvent.click(dialog.getByRole("checkbox", { name: "Update runway 25C" }));
    await userEvent.click(dialog.getByRole("checkbox", { name: "Add gate H1" }));
    await userEvent.click(dialog.getByRole("button", { name: "Apply 4 changes" }));

    await waitFor(() => expect(pushed).toHaveBeenCalledWith(frankfurt.id, expect.any(Array)));
    await expect(sortedItems(pushed.mock.lastCall)).toEqual(
      ["gate:H1", "parkingPosition:H 1", "runway:25C", "terminal:T3"].sort(),
    );
    await expect(await dialog.findByText("Outcome")).toBeInTheDocument();
    await expect(dialog.getAllByRole("listitem")).toHaveLength(4);
    await expect(dialog.getByText("25C")).toBeInTheDocument();
    await expect(args.onApplied).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Done" }));
    await expect(args.close).toHaveBeenCalled();
  },
};

export const WaitingForTheApply: Story = {
  decorators: [
    withApi({ airportService: { pullOpenStreetMapProposal: pulled, pushOpenStreetMapProposal: pushPending } }),
  ],
  parameters: {
    docs: {
      description: {
        story: "The API hasn't answered the apply yet, so neither the apply nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);
    await userEvent.click(dialog.getByRole("checkbox", { name: "Update runway 25C" }));
    await userEvent.click(dialog.getByRole("button", { name: "Apply 1 change" }));

    await expect(pushPending).toHaveBeenCalledWith(frankfurt.id, ["runway:25C"]);
    await expect(dialog.getByRole("button", { name: /Applying/ })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
  },
};

export const RemovingARecord: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Stand V152 is no longer in OpenStreetMap. Selecting its removal turns the confirm red and the note says a record will be deleted, so ⌘↵ no longer applies; only a click does.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);
    await userEvent.click(dialog.getByRole("checkbox", { name: "Remove parking stand V 152" }));

    await expect(dialog.getByText("Deletes 1 record that OpenStreetMap no longer reports.")).toBeInTheDocument();
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(pushed).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Apply 1 change" }));
    await waitFor(() => expect(pushed).toHaveBeenCalledWith(frankfurt.id, ["parkingPosition:V 152"]));
    await expect(await dialog.findByText("Outcome")).toBeInTheDocument();
    await expect(dialog.getByText("V 152")).toBeInTheDocument();
  },
};

export const PullingFreshData: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The review came from the pull already held, so Operations ask for fresh data. The new review replaces the old one and starts with nothing selected again.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);
    await userEvent.click(dialog.getByRole("checkbox", { name: "Add gate H1" }));
    await userEvent.click(dialog.getByRole("button", { name: "Pull fresh data" }));

    await expect(pulled).toHaveBeenLastCalledWith(frankfurt.id, true);
    await waitFor(() =>
      expect(dialog.queryByText("from the pull already held for this airport")).not.toBeInTheDocument(),
    );
    await expect(dialog.getByRole("checkbox", { name: "Add gate H1" })).not.toBeChecked();
    await expect(dialog.getByRole("button", { name: "Apply changes" })).toBeDisabled();
  },
};

export const ReadingFreshData: Story = {
  decorators: [
    withApi({ airportService: { pullOpenStreetMapProposal: refreshing, pushOpenStreetMapProposal: pushed } }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Overpass hasn't answered the fresh pull yet. The old review stays in view with its selection, but nothing can be applied until the new one arrives.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);
    await userEvent.click(dialog.getByRole("checkbox", { name: "Update runway 25C" }));
    await userEvent.click(dialog.getByRole("button", { name: "Pull fresh data" }));

    await expect(refreshing).toHaveBeenLastCalledWith(frankfurt.id, true);
    await expect(await dialog.findByRole("progressbar", { name: "Reading OpenStreetMap" })).toBeInTheDocument();
    await expect(dialog.queryByRole("button", { name: "Pull fresh data" })).not.toBeInTheDocument();
    await expect(dialog.getByRole("checkbox", { name: "Update runway 25C" })).toBeChecked();
    await expect(dialog.getByRole("button", { name: "Apply 1 change" })).toBeDisabled();
  },
};

export const NothingToApply: Story = {
  decorators: [
    withApi({
      airportService: { pullOpenStreetMapProposal: async () => nothingToApply, pushOpenStreetMapProposal: pushed },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story: "Every record OpenStreetMap reports already matches Frankfurt, so there is nothing to select or apply.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);

    await expect(
      dialog.getByText("OpenStreetMap reports nothing this airport does not already hold. There is nothing to apply."),
    ).toBeInTheDocument();
    await expect(dialog.queryByRole("checkbox")).not.toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: "Apply changes" })).toBeDisabled();
  },
};

export const NoPullHeld: Story = {
  decorators: [
    withApi({ airportService: { pullOpenStreetMapProposal: pulled, pushOpenStreetMapProposal: pullExpired } }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The pull the review came from expired before Operations applied, so the API holds nothing to apply against. Nothing is written: the review stays as it was for another try, and the app says in a toast to pull the data again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);
    await userEvent.click(dialog.getByRole("checkbox", { name: "Update runway 25C" }));
    await userEvent.click(dialog.getByRole("button", { name: "Apply 1 change" }));

    await waitFor(() => expect(pullExpired).toHaveBeenCalledWith(frankfurt.id, ["runway:25C"]));
    await waitFor(() => expect(dialog.getByRole("button", { name: "Apply 1 change" })).toBeEnabled());
    await expect(dialog.queryByText("Outcome")).not.toBeInTheDocument();
    await expect(dialog.getByRole("checkbox", { name: "Update runway 25C" })).toBeChecked();
    await expect(args.onApplied).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const PartlyApplied: Story = {
  decorators: [
    withApi({ airportService: { pullOpenStreetMapProposal: pulled, pushOpenStreetMapProposal: pushedInPart } }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Terminal 3 and stand H1 were written but gate H1 failed, and the outcome says why against it. Review again reads OpenStreetMap once more and opens a new review.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);
    await userEvent.click(dialog.getByRole("checkbox", { name: "Add gate H1" }));
    await userEvent.click(dialog.getByRole("button", { name: "Apply 3 changes" }));

    await waitFor(() => expect(pushedInPart).toHaveBeenCalledWith(frankfurt.id, expect.any(Array)));
    await expect(sortedItems(pushedInPart.mock.lastCall)).toEqual(
      ["gate:H1", "parkingPosition:H 1", "terminal:T3"].sort(),
    );
    await expect(
      await dialog.findByText("One change could not be applied. Its reason is given below."),
    ).toBeInTheDocument();
    await expect(dialog.getByText("Gate H1 already exists at this airport.")).toBeInTheDocument();
    await expect(args.onApplied).toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: /Review again/ }));
    await waitFor(() => expect(pulled).toHaveBeenCalledTimes(2));
    await expect(pulled).toHaveBeenLastCalledWith(frankfurt.id, false);
    await expect(await dialog.findByRole("button", { name: "Apply changes" })).toBeDisabled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const OpenStreetMapUnreachable: Story = {
  decorators: [
    withApi({ airportService: { pullOpenStreetMapProposal: unreachable, pushOpenStreetMapProposal: pushed } }),
  ],
  parameters: {
    docs: {
      description: {
        story: "Overpass couldn't be reached, so the dialog says so under the prompt and the pull can be tried again.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await userEvent.click(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" }));

    await expect(
      await dialog.findByText("OpenStreetMap could not be reached. Try again in a moment."),
    ).toBeInTheDocument();
    await expect(unreachable).toHaveBeenCalledWith(frankfurt.id, false);
    await expect(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" })).toBeEnabled();
  },
};

export const NoAerodromeInOpenStreetMap: Story = {
  decorators: [
    withApi({ airportService: { pullOpenStreetMapProposal: noAerodrome, pushOpenStreetMapProposal: pushed } }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "OpenStreetMap has no aerodrome filed under EDDF, so there is nothing to compare and the dialog says so.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await userEvent.click(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" }));

    await expect(await dialog.findByText("OpenStreetMap holds no aerodrome under EDDF.")).toBeInTheDocument();
    await expect(noAerodrome).toHaveBeenCalledWith(frankfurt.id, false);
  },
};
