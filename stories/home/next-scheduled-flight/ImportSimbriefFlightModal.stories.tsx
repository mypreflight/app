import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { ImportSimbriefFlightModal } from "~/features/flight/components/Modal/ImportSimbriefFlightModal";
import type { SimbriefAccount } from "~/features/user";
import { flightFixture } from "../../fixtures/flights";
import { withApi } from "../../support/api";

const latestPlan: SimbriefAccount = {
  simbriefUserId: "123456",
  latestFlight: {
    callsign: "DLH80",
    origin: { icaoCode: "EDDF", iataCode: "FRA", city: "Frankfurt", name: "FRANKFURT/MAIN" },
    destination: { icaoCode: "KJFK", iataCode: "JFK", city: "New York", name: "NEW YORK JFK" },
    scheduledOffBlockTime: "2026-01-05T09:00:00.000Z",
    scheduledOnBlockTime: "2026-01-05T17:25:00.000Z",
    aircraft: { registration: "D-AIMC", type: "A339", name: "A330-900", seats: null },
    passengers: 348,
    generatedAt: "2026-01-05T06:12:00.000Z",
  },
};

const planAboveSeats: SimbriefAccount = {
  ...latestPlan,
  latestFlight: {
    ...latestPlan.latestFlight,
    aircraft: { ...latestPlan.latestFlight.aircraft, seats: 288 },
  },
};

const acceptsPlansAboveSeats = async () => ({ refusePlansAboveSeatCapacity: false });

const refusesPlansAboveSeats = async () => ({ refusePlansAboveSeatCapacity: true });

const awaitingSeatAcceptance = {
  statusCode: 409,
  message:
    "The SimBrief plan carries 348 passengers, but the cabin of its aircraft seats 288. Accept the plan to import it with 288 passengers on the passenger list and its weights as planned.",
};

const meta = {
  title: "Home/Next scheduled flight/Import from SimBrief",
  component: ImportSimbriefFlightModal,
  decorators: [
    withApi({
      userService: { verifySimbriefUser: async () => latestPlan, fetchSimbriefSettings: acceptsPlansAboveSeats },
    }),
  ],
  args: {
    simbriefUserId: "123456",
    imported: fn(),
    close: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opened from the Next scheduled flight card while the pilot has no flight in progress. It shows the latest plan in the pilot's SimBrief account, so they can tell it's the one they just generated, then imports it and checks them in with the plan's estimated times.",
      },
    },
  },
} satisfies Meta<typeof ImportSimbriefFlightModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const LatestPlan: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The plan loaded from SimBrief, line by line: FRA to JFK with their cities, the scheduled off-block and on-block with the block time between them, and D-AIMC with its type.",
      },
    },
  },
  play: async () => {
    const body = within(document.body);

    await expect(await body.findByText("D-AIMC")).toBeInTheDocument();
    await expect(body.getByText("Frankfurt")).toBeInTheDocument();
    await expect(body.getByText("8h 25m")).toBeInTheDocument();
    await expect(body.getByText("A330-900")).toBeInTheDocument();
  },
};

export const LoadingPlan: Story = {
  decorators: [
    withApi({
      userService: { verifySimbriefUser: () => new Promise<never>(() => {}) },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "SimBrief hasn't answered the preview yet. The tile's outline holds its place, so the plan drops in without the modal changing size.",
      },
    },
  },
  play: async () => {
    const body = within(document.body);

    await expect(await body.findByText("Loading your latest plan…")).toBeInTheDocument();
    await expect(body.getByRole("button", { name: "Import and check in" })).toBeEnabled();
  },
};

const unansweredPreview = fn(() => new Promise<never>(() => {}));

export const PrefetchedPlan: Story = {
  args: { prefetchedPlan: Promise.resolve(latestPlan) },
  decorators: [
    withApi({
      userService: { verifySimbriefUser: unansweredPreview },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The dashboard started loading the plan when the pointer reached the Import button, so the modal shows that plan instead of asking SimBrief again.",
      },
    },
  },
  play: async () => {
    const body = within(document.body);

    await expect(await body.findByText("D-AIMC")).toBeInTheDocument();
    await expect(unansweredPreview).not.toHaveBeenCalled();
  },
};

export const Importing: Story = {
  decorators: [
    withApi({
      userService: { verifySimbriefUser: async () => latestPlan },
      flightService: { importFlightFromSimbrief: () => new Promise<never>(() => {}) },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The pilot pressed Import and check in. The note about estimated times gives way to the import's stages, ticking off under the plan, and the modal can't be dismissed until the server answers.",
      },
    },
  },
  play: async () => {
    const body = within(document.body);

    await body.findByText("D-AIMC");
    await userEvent.click(body.getByRole("button", { name: "Import and check in" }));

    const progress = await body.findByRole("list", { name: "Import progress" });
    const current = within(progress)
      .getAllByRole("listitem")
      .find((step) => step.getAttribute("aria-current") === "step");

    await expect(current).toHaveTextContent("Retrieving the OFP from SimBrief");
    await expect(current).toHaveTextContent("DLH80");
    await expect(body.getByRole("button", { name: "Cancel" })).toBeDisabled();
  },
};

export const ImportedAndCheckedIn: Story = {
  decorators: [
    withApi({
      userService: { verifySimbriefUser: async () => latestPlan },
      flightService: { importFlightFromSimbrief: async () => flightFixture() },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The server answered before the timed stages ran out, so the rest tick off at once and every stage reads done for a moment before the flight page opens.",
      },
    },
  },
  play: async ({ args }) => {
    const body = within(document.body);

    await body.findByText("D-AIMC");
    await userEvent.click(body.getByRole("button", { name: "Import and check in" }));
    await waitFor(() => expect(args.imported).toHaveBeenCalled(), { timeout: 3000 });

    const steps = within(body.getByRole("list", { name: "Import progress" })).getAllByRole("listitem");

    for (const step of steps) {
      await expect(step).toHaveTextContent("done");
    }
  },
};

export const ImportFailed: Story = {
  decorators: [
    withApi({
      userService: { verifySimbriefUser: async () => latestPlan },
      flightService: { importFlightFromSimbrief: async () => Promise.reject({ statusCode: 500 }) },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The server failed without saying at which stage. The modal doesn't guess one: the stages give way to the plan again, the title says the flight cannot be imported, the alert says what happened, and the import can be retried.",
      },
    },
  },
  play: async () => {
    const body = within(document.body);

    await body.findByText("D-AIMC");
    await userEvent.click(body.getByRole("button", { name: "Import and check in" }));

    await expect(await body.findByRole("alert")).toHaveTextContent("The import failed on our side.");
    await expect(body.queryByRole("list", { name: "Import progress" })).not.toBeInTheDocument();
    await expect(body.getByRole("dialog", { name: "Cannot import this flight" })).toBeInTheDocument();
    await expect(body.getByRole("button", { name: "Import and check in" })).toBeEnabled();
  },
};

export const PreviewUnavailable: Story = {
  decorators: [
    withApi({
      userService: { verifySimbriefUser: async () => Promise.reject({ statusCode: 502 }) },
    }),
  ],
  parameters: {
    docs: {
      description: { story: "SimBrief didn't answer the preview. The import stays available, because it asks again." },
    },
  },
  play: async () => {
    const body = within(document.body);

    await expect(
      await body.findByText("Your latest plan couldn’t be previewed. You can still import it."),
    ).toBeInTheDocument();
    await expect(body.getByRole("button", { name: "Import and check in" })).toBeEnabled();
  },
};

export const ImportRefused: Story = {
  decorators: [
    withApi({
      userService: { verifySimbriefUser: async () => latestPlan },
      flightService: {
        importFlightFromSimbrief: async () =>
          Promise.reject({ statusCode: 404, message: "Operator with given ICAO code not found." }),
      },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The plan's airline isn't in MyPreflight, so the import is refused at the operator and aircraft stage and the modal says why.",
      },
    },
  },
  play: async ({ args }) => {
    const body = within(document.body);

    await body.findByText("D-AIMC");
    await userEvent.click(body.getByRole("button", { name: "Import and check in" }));

    await expect(await body.findByRole("alert")).toHaveTextContent("MyPreflight doesn’t have this plan’s airline yet.");
    await expect(body.getByText("Verifying the operator and aircraft").closest("li")).toHaveTextContent("failed");
    await expect(args.imported).not.toHaveBeenCalled();
  },
};

const acceptedImport = fn(async () => flightFixture());

export const PlanAboveSeats: Story = {
  decorators: [
    withApi({
      userService: { verifySimbriefUser: async () => planAboveSeats, fetchSimbriefSettings: acceptsPlansAboveSeats },
      flightService: { importFlightFromSimbrief: acceptedImport },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "SimBrief planned 348 passengers, but the cabin layout of D-AIMC seats 288. The pilot either rejects the plan, to edit it in SimBrief, or accepts it as it is: the passenger list then stops at 288 while payload, zero fuel weight and fuel stay as planned.",
      },
    },
  },
  play: async ({ args }) => {
    const body = within(document.body);

    await expect(await body.findByRole("status")).toHaveTextContent(
      "Or accept it as it is: the passenger list stops at 288 passengers",
    );
    await expect(body.getByRole("status")).toHaveTextContent("Too many passengers for this aircraft");
    await expect(body.getByRole("button", { name: "Reject plan" })).toBeEnabled();

    await userEvent.click(body.getByRole("button", { name: "Accept and check in" }));

    await waitFor(() => expect(args.imported).toHaveBeenCalled(), { timeout: 3000 });
    await expect(acceptedImport).toHaveBeenCalledWith(true);
  },
};

export const PlanAboveSeatsRefused: Story = {
  decorators: [
    withApi({
      userService: { verifySimbriefUser: async () => planAboveSeats, fetchSimbriefSettings: refusesPlansAboveSeats },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The same plan for a pilot who turned on SimBrief pax validation. Nothing can be imported: the dialog says it cannot import the flight, gives both numbers, sends the pilot to SimBrief and links to the setting.",
      },
    },
  },
  play: async () => {
    const body = within(document.body);

    await expect(await body.findByRole("dialog", { name: "Cannot import this flight" })).toBeInTheDocument();
    await expect(await body.findByRole("alert")).toHaveTextContent(
      "Your flight plan in SimBrief defines 348 passengers, while the real D-AIMC aircraft carries a maximum of 288 passengers.",
    );
    await expect(body.getByRole("alert")).toHaveTextContent(
      "You cannot proceed because you turned on SimBrief pax validation.",
    );
    await expect(body.getByRole("alert")).toHaveTextContent("Too many passengers for this aircraft");
    await expect(body.getByRole("link", { name: "SimBrief pax validation" })).toHaveAttribute(
      "href",
      "/me/account#simbrief-seats",
    );
    await expect(body.queryByText("FRA")).not.toBeInTheDocument();
    await expect(body.getByRole("button", { name: "Import and check in" })).toBeDisabled();
    await expect(body.getByRole("button", { name: "Cancel" })).toBeEnabled();
  },
};

let previewAsks = 0;

const previewFindingSeats = async () => {
  previewAsks += 1;

  return previewAsks === 1 ? latestPlan : planAboveSeats;
};

export const SeatsFoundAtImport: Story = {
  beforeEach: () => {
    previewAsks = 0;
  },
  decorators: [
    withApi({
      userService: { verifySimbriefUser: previewFindingSeats, fetchSimbriefSettings: acceptsPlansAboveSeats },
      flightService: { importFlightFromSimbrief: async () => Promise.reject(awaitingSeatAcceptance) },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The preview knew no seats for the aircraft, but the import found more passengers than seats: Operations gave it a cabin layout in the meantime. The stages give way to the plan again, now with the choice to accept or reject it.",
      },
    },
  },
  play: async () => {
    const body = within(document.body);

    await body.findByText("D-AIMC");
    await userEvent.click(body.getByRole("button", { name: "Import and check in" }));

    await expect(await body.findByRole("status")).toHaveTextContent(
      "Or accept it as it is: the passenger list stops at 288 passengers",
    );
    await expect(body.queryByRole("list", { name: "Import progress" })).not.toBeInTheDocument();
    await expect(body.getByRole("button", { name: "Accept and check in" })).toBeEnabled();
  },
};

export const AboveSeatsForOperations: Story = {
  args: { checksIn: false },
  decorators: [
    withApi({
      userService: { verifySimbriefUser: async () => planAboveSeats },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Operations import with one click from the flights list, and this modal opens only when the plan carries more passengers than seats. They have no setting to refuse such plans, so they always choose, and accepting creates the flight without checking anyone in.",
      },
    },
  },
  play: async () => {
    const body = within(document.body);

    await expect(await body.findByRole("status")).toHaveTextContent(
      "Or accept it as it is: the passenger list stops at 288 passengers",
    );
    await expect(body.getByRole("button", { name: "Accept and import" })).toBeEnabled();
  },
};
