import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, type Mock, userEvent, waitFor } from "storybook/test";
import { EnrichAirportDataModal } from "~/features/airport/components/Enrichment/EnrichAirportDataModal";
import {
  type AirportOsmProposal,
  type AirportOsmPullState,
  type AirportOsmPushResult,
  OsmChangeStatus,
  type OsmProposedChange,
  OsmPullFailureReason,
  OsmPullStatus,
  OsmPushOutcome,
  OsmResource,
} from "~/features/airport/model/airport.model";
import { MINUTE_MS } from "~/shared/lib/time";
import { frankfurt } from "../../fixtures/frankfurt";
import { type ServiceStubs, withApi } from "../../support/api";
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
  {
    key: "groundDetail:all",
    resource: OsmResource.GroundDetail,
    label: "all",
    status: OsmChangeStatus.Updated,
    fields: [
      { field: "taxiways", current: 598, proposed: 606 },
      { field: "holdingPoints", current: 214, proposed: 217 },
      { field: "papis", current: 12, proposed: 12 },
    ],
    requires: [],
  },
];

const heldProposal: AirportOsmProposal = {
  airportId: frankfurt.id,
  icaoCode: frankfurt.icaoCode,
  source: "OpenStreetMap via Overpass",
  providerName: "Flughafen Frankfurt am Main",
  pulledAt: new Date(Date.now() - 20 * MINUTE_MS).toISOString(),
  fromCache: true,
  isGroundDetailRead: true,
  groundDetailFailure: null,
  summary: { added: 3, updated: 3, removed: 1, notChanged: 11 },
  changes,
};

const withoutGroundDetail: AirportOsmProposal = {
  ...heldProposal,
  isGroundDetailRead: false,
  groundDetailFailure: OsmPullFailureReason.Unavailable,
  summary: { added: 3, updated: 2, removed: 1, notChanged: 11 },
  changes: changes.filter((change) => change.resource !== OsmResource.GroundDetail),
};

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

function pullState(state: Partial<AirportOsmPullState> = {}): AirportOsmPullState {
  return {
    airportId: frankfurt.id,
    status: OsmPullStatus.Idle,
    held: false,
    elapsedSeconds: null,
    attempt: null,
    failure: null,
    ...state,
  };
}

const UNAVAILABLE = { reason: OsmPullFailureReason.Unavailable, message: "OpenStreetMap airport data is unavailable." };

const nothingHeld = pullState();
const pullHeld = pullState({ held: true });
const reading = pullState({ status: OsmPullStatus.Pulling, elapsedSeconds: 0, attempt: 1 });
const readingAgain = pullState({ status: OsmPullStatus.Pulling, elapsedSeconds: 75, attempt: 2, failure: UNAVAILABLE });
const unreachableAfterThreeTries = pullState({ status: OsmPullStatus.Failed, attempt: 3, failure: UNAVAILABLE });
const noAerodromeUnderEddf = pullState({
  status: OsmPullStatus.Failed,
  attempt: 1,
  failure: {
    reason: OsmPullFailureReason.AerodromeNotFound,
    message: "OpenStreetMap holds no aerodrome for ICAO code EDDF.",
  },
});

type PullStub = Mock<(airportId: string) => Promise<AirportOsmPullState>>;

/** Answers the dialog's look on opening with nothing held, and every later look with `state`. */
function opensOnNothingThen(state: AirportOsmPullState): PullStub {
  const stub: PullStub = fn(async (_airportId: string) => (stub.mock.calls.length > 1 ? state : nothingHeld));
  return stub;
}

const opensOnNothing = fn(async (_airportId: string) => nothingHeld);
const heldOnceRead = opensOnNothingThen(pullHeld);
const stillReading = opensOnNothingThen(reading);
const stillReadingAgain = opensOnNothingThen(readingAgain);
const readAtOnce = fn(async (_airportId: string) => pullHeld);
const readingStarted = fn(async (_airportId: string) => reading);
const readingAgainStarted = fn(async (_airportId: string) => readingAgain);
const refreshing: PullStub = fn(async (_airportId: string) => (refreshing.mock.calls.length > 1 ? reading : pullHeld));
const unreachable = fn(async (_airportId: string) => unreachableAfterThreeTries);
const noAerodrome = fn(async (_airportId: string) => noAerodromeUnderEddf);
const proposed = fn(async (_airportId: string) => heldProposal);
const proposedWithoutGround = fn(async (_airportId: string) => withoutGroundDetail);
const pushed = fn(async (_airportId: string, items: string[]) => appliedAsSelected(items));
const pushedInPart = fn(async (_airportId: string, _items: string[]) => partlyApplied);
const pushPending = fn((_airportId: string, _items: string[]) => new Promise<never>(() => {}));
const pullExpired = fn(async (_airportId: string, _items: string[]) => {
  throw { statusCode: 409, error: "Conflict", message: "No OpenStreetMap pull is held for this airport." };
});

/** OpenStreetMap answers before the dialog first looks, and the review comes from the pull it leaves held. */
function airportApi(stubs: NonNullable<ServiceStubs["airportService"]> = {}) {
  return withApi({
    airportService: {
      fetchOpenStreetMapPull: heldOnceRead,
      startOpenStreetMapPull: readAtOnce,
      fetchOpenStreetMapProposal: proposed,
      pushOpenStreetMapProposal: pushed,
      ...stubs,
    },
  });
}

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
  decorators: [airportApi()],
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
          "Opens from Enrich data in an airport's header and from Enrich on an Airports list row, for Operations. Pulling reads OpenStreetMap for the airport's ICAO code in the background and compares it, record by record, with the airport's boundary, location, runways, terminals, stands and gates. The read writes nothing and can take a few minutes; it carries on with the dialog closed, and the dialog picks it up, or the pull it left, when it opens again. While OpenStreetMap can't be reached it is read up to three times in all. A pull is held for an hour, and the dialog opens straight on its review. The review lists each record OpenStreetMap would add, update or remove, with the fields beside the values held today; records that already match stay hidden unless asked for. Nothing is selected to begin with. Selecting a record also selects what it needs, such as a new gate's new terminal and stand, and unselecting one drops what needs it. Only the selected records are applied, and the confirm turns red once a removal is among them, because a removal deletes the record. The outcome lists what was written and what failed, and why.",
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
      "Ground detail",
    ]);

    const footerClose = dialog.getAllByRole("button", { name: "Close" }).at(-1);
    await expect(footerClose).toHaveAttribute("aria-keyshortcuts", "Escape");
    await userEvent.click(footerClose as HTMLElement);
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(heldOnceRead).toHaveBeenCalledWith(frankfurt.id);
    await expect(readAtOnce).not.toHaveBeenCalled();
  },
};

export const Reading: Story = {
  decorators: [airportApi({ fetchOpenStreetMapPull: stillReading, startOpenStreetMapPull: readingStarted })],
  parameters: {
    docs: {
      description: {
        story:
          "Operations started the pull with ⌘↵ (Ctrl↵ off Apple devices) and Overpass hasn't answered. A clock counts how long it has taken, the dialog says it can be closed while the read carries on, and the pull can't be started twice.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(readingStarted).toHaveBeenCalledWith(frankfurt.id);
    await expect(await dialog.findByRole("progressbar", { name: "Reading OpenStreetMap" })).toBeInTheDocument();
    await expect(dialog.getByText(/You can close this window: the read carries on/)).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" })).toBeDisabled();
  },
};

export const ReadingAgain: Story = {
  decorators: [airportApi({ fetchOpenStreetMapPull: stillReadingAgain, startOpenStreetMapPull: readingAgainStarted })],
  parameters: {
    docs: {
      description: {
        story:
          "OpenStreetMap couldn't be reached on the first read, so the API is reading it again. The clock keeps counting from when the pull started, a minute and a quarter ago.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await userEvent.click(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" }));

    await expect(
      await dialog.findByText(/OpenStreetMap couldn't be reached, so it's being read again/),
    ).toBeInTheDocument();
    await expect(dialog.getByText(/^1:1\d$/)).toBeInTheDocument();
  },
};

export const PickingUpARead: Story = {
  decorators: [airportApi({ fetchOpenStreetMapPull: fn(async (_airportId: string) => readingAgain) })],
  parameters: {
    docs: {
      description: {
        story:
          "Operations started a pull, closed the dialog and opened it again while OpenStreetMap was still being read. The dialog picks the read up where it is rather than starting another.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");

    await expect(await dialog.findByRole("progressbar", { name: "Reading OpenStreetMap" })).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" })).toBeDisabled();
    await expect(readAtOnce).not.toHaveBeenCalled();
  },
};

export const OpeningOnAHeldPull: Story = {
  decorators: [airportApi({ fetchOpenStreetMapPull: fn(async (_airportId: string) => pullHeld) })],
  parameters: {
    docs: {
      description: {
        story:
          "A pull from the last hour is held for Frankfurt, so the dialog opens straight on its review without reading OpenStreetMap again.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");

    await expect(await dialog.findByText("OpenStreetMap via Overpass")).toBeInTheDocument();
    await expect(proposed).toHaveBeenCalledWith(frankfurt.id);
    await expect(readAtOnce).not.toHaveBeenCalled();
  },
};

export const Review: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "OpenStreetMap answers for Frankfurt: Terminal 3 with its stand H1 and gate H1 to add, the boundary and runway 25C to update, and stand V152 to remove. The eleven records that already match stay out of the way until asked for, nothing is selected yet, and a record opens to show its fields.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);

    await expect(readAtOnce).toHaveBeenCalledWith(frankfurt.id);
    await expect(proposed).toHaveBeenCalledWith(frankfurt.id);
    await expect(dialog.getByText(/listed as Flughafen Frankfurt am Main/)).toBeInTheDocument();
    await expect(dialog.getByRole("checkbox", { name: /3\s*to add/ })).not.toBeChecked();
    await expect(dialog.getByRole("checkbox", { name: /3\s*to update/ })).not.toBeChecked();
    await expect(dialog.getByRole("checkbox", { name: "Update ground detail" })).toBeChecked();
    await expect(dialog.getByRole("checkbox", { name: /1\s*to remove/ })).not.toBeChecked();
    await expect(dialog.getByText("already matching")).toBeInTheDocument();
    for (const record of ["Add gate H1", "Update runway 25C", "Remove parking stand V 152"]) {
      await expect(dialog.getByRole("checkbox", { name: record })).not.toBeChecked();
    }
    await expect(dialog.getByRole("button", { name: "Apply 1 change" })).toBeEnabled();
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

export const GroundDetail: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The taxiways, holding points and the rest of the ground come with the same read, as one change that starts ticked. It counts each kind that differs, and says when the elements of a kind were only redrawn. Applying it alone sends just that.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);

    await expect(dialog.getByText("and 2 more kinds")).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("button", { name: /Whole airport/ }));
    await expect(dialog.getByText("Holding points")).toBeInTheDocument();
    await expect(dialog.getByText("redrawn, none added or removed")).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: "Apply 1 change" }));
    await waitFor(() => expect(pushed).toHaveBeenCalledWith(frankfurt.id, ["groundDetail:all"]));
    await expect(await dialog.findByText("Outcome")).toBeInTheDocument();
    await expect(dialog.getByText("Whole airport")).toBeInTheDocument();
  },
};

export const GroundDetailUnreachable: Story = {
  decorators: [airportApi({ fetchOpenStreetMapProposal: proposedWithoutGround })],
  parameters: {
    docs: {
      description: {
        story:
          "The runways, terminals, stands and gates were read but the ground detail wasn't. The review says so, and the rest can be applied without it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);

    await expect(dialog.getByRole("alert")).toHaveTextContent(
      "The ground detail could not be read. Apply the rest now, or pull fresh data to try again.",
    );
    await expect(dialog.queryByRole("checkbox", { name: "Update ground detail" })).not.toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: "Apply changes" })).toBeDisabled();
  },
};

export const SelectingWithDependencies: Story = {
  decorators: [airportApi({ fetchOpenStreetMapProposal: proposedWithoutGround })],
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
  decorators: [airportApi({ fetchOpenStreetMapProposal: proposedWithoutGround })],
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
    airportApi({ fetchOpenStreetMapProposal: proposedWithoutGround, pushOpenStreetMapProposal: pushPending }),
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
  decorators: [airportApi({ fetchOpenStreetMapProposal: proposedWithoutGround })],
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
  decorators: [airportApi({ fetchOpenStreetMapProposal: proposedWithoutGround })],
  parameters: {
    docs: {
      description: {
        story:
          "Operations ask for fresh data. OpenStreetMap is read again, and the new review replaces the old one and starts with nothing selected again.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);
    await userEvent.click(dialog.getByRole("checkbox", { name: "Add gate H1" }));
    await userEvent.click(dialog.getByRole("button", { name: "Pull fresh data" }));

    await expect(readAtOnce).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(proposedWithoutGround).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(dialog.getByRole("checkbox", { name: "Add gate H1" })).not.toBeChecked());
    await expect(dialog.getByRole("button", { name: "Apply changes" })).toBeDisabled();
  },
};

export const ReadingFreshData: Story = {
  decorators: [
    airportApi({
      fetchOpenStreetMapProposal: proposedWithoutGround,
      fetchOpenStreetMapPull: stillReading,
      startOpenStreetMapPull: refreshing,
    }),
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

    await expect(refreshing).toHaveBeenCalledTimes(2);
    await expect(await dialog.findByRole("progressbar", { name: "Reading OpenStreetMap" })).toBeInTheDocument();
    await expect(dialog.queryByRole("button", { name: "Pull fresh data" })).not.toBeInTheDocument();
    await expect(dialog.getByRole("checkbox", { name: "Update runway 25C" })).toBeChecked();
    await expect(dialog.getByRole("button", { name: "Apply 1 change" })).toBeDisabled();
  },
};

export const NothingToApply: Story = {
  decorators: [airportApi({ fetchOpenStreetMapProposal: async (_airportId: string) => nothingToApply })],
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
    airportApi({ fetchOpenStreetMapProposal: proposedWithoutGround, pushOpenStreetMapProposal: pullExpired }),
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
    airportApi({ fetchOpenStreetMapProposal: proposedWithoutGround, pushOpenStreetMapProposal: pushedInPart }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Terminal 3 and stand H1 were written but gate H1 failed, and the outcome says why against it. Review again compares the pull held for Frankfurt with what the airport holds now and opens a new review, without reading OpenStreetMap again.",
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
    await waitFor(() => expect(proposedWithoutGround).toHaveBeenCalledTimes(2));
    await expect(readAtOnce).toHaveBeenCalledTimes(1);
    await expect(await dialog.findByRole("button", { name: "Apply changes" })).toBeDisabled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const ReviewingAgainAfterThePullExpired: Story = {
  decorators: [
    airportApi({ fetchOpenStreetMapProposal: proposedWithoutGround, fetchOpenStreetMapPull: opensOnNothing }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Operations applied a change and asked to review again after the hour the pull is held for. The dialog says the pull has expired and goes back to the prompt, rather than reading OpenStreetMap again behind an unseen wait.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await readOpenStreetMap(dialog);
    await userEvent.click(dialog.getByRole("checkbox", { name: "Update runway 25C" }));
    await userEvent.click(dialog.getByRole("button", { name: "Apply 1 change" }));
    await userEvent.click(await dialog.findByRole("button", { name: /Review again/ }));

    await expect(
      await dialog.findByText("The pull held for this airport has expired. Pull the data again."),
    ).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" })).toBeEnabled();
    await expect(proposedWithoutGround).toHaveBeenCalledTimes(1);
  },
};

export const OpenStreetMapUnreachable: Story = {
  decorators: [airportApi({ startOpenStreetMapPull: unreachable })],
  parameters: {
    docs: {
      description: {
        story:
          "OpenStreetMap couldn't be reached in three reads, so the dialog says so under the prompt and the pull can be tried again.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await userEvent.click(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" }));

    await expect(
      await dialog.findByText("OpenStreetMap could not be reached in 3 tries. Try again in a few minutes."),
    ).toBeInTheDocument();
    await expect(unreachable).toHaveBeenCalledWith(frankfurt.id);
    await expect(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" })).toBeEnabled();
  },
};

export const NoAerodromeInOpenStreetMap: Story = {
  decorators: [airportApi({ startOpenStreetMapPull: noAerodrome })],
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
    await expect(noAerodrome).toHaveBeenCalledWith(frankfurt.id);
  },
};

export const ReadInterrupted: Story = {
  decorators: [airportApi({ fetchOpenStreetMapPull: opensOnNothing, startOpenStreetMapPull: readingStarted })],
  parameters: {
    docs: {
      description: {
        story:
          "The API restarted while it was reading OpenStreetMap, so the read was lost and no pull is held. The dialog says so and the pull can be started again.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");
    await userEvent.click(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" }));

    await expect(
      await dialog.findByText("The read stopped before OpenStreetMap answered. Pull the data again.", undefined, {
        timeout: 5000,
      }),
    ).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" })).toBeEnabled();
  },
};

export const OpeningAfterAFailedRead: Story = {
  decorators: [airportApi({ fetchOpenStreetMapPull: fn(async (_airportId: string) => unreachableAfterThreeTries) })],
  parameters: {
    docs: {
      description: {
        story:
          "The last pull, started before the dialog was closed, failed and left nothing held. The dialog opens on why, ready to pull again.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Enrich airport from OpenStreetMap");

    await expect(
      await dialog.findByText("OpenStreetMap could not be reached in 3 tries. Try again in a few minutes."),
    ).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: "Pull data from OpenStreetMap" })).toBeEnabled();
  },
};
