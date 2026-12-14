import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { SimbriefImportChecklist } from "~/features/flight/components/Modal/SimbriefImportChecklist";
import { simbriefImportSteps } from "~/features/flight/model/calculation/simbriefImportSteps.calculation";
import type { SimbriefFlight } from "~/features/user";
import { atWidth, CARD_WIDTHS } from "../../support/frames";

const plan: SimbriefFlight = {
  callsign: "DLH80",
  origin: { icaoCode: "EDDF", iataCode: "FRA", city: "Frankfurt", name: "FRANKFURT/MAIN" },
  destination: { icaoCode: "KJFK", iataCode: "JFK", city: "New York", name: "NEW YORK JFK" },
  scheduledOffBlockTime: "2026-01-05T09:00:00.000Z",
  scheduledOnBlockTime: "2026-01-05T17:25:00.000Z",
  aircraft: { registration: "D-AIMC", type: "A339", name: "A330-900", seats: null },
  passengers: 348,
  generatedAt: "2026-01-05T06:12:00.000Z",
};

const meta = {
  title: "Home/Next scheduled flight/Import progress",
  component: SimbriefImportChecklist,
  decorators: [atWidth(CARD_WIDTHS.laptop)],
  args: {
    steps: simbriefImportSteps(plan),
    progress: { phase: "running", at: 2, finishing: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "What the SimBrief import modal shows while the plan is imported: the stages the import runs through, in the order the server runs them, with the plan's callsign, aircraft and airports beside the stages that handle them. Each stage holds for a set time, and the last one, the check-in, holds until the server answers; then the rest tick off at once.",
      },
    },
  },
} satisfies Meta<typeof SimbriefImportChecklist>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InProgress: Story = {
  parameters: {
    docs: {
      description: {
        story: "Two stages done, the airports being imported, the rest waiting.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const steps = canvas.getAllByRole("listitem");

    await expect(steps).toHaveLength(8);
    await expect(steps[0]).toHaveTextContent("Retrieving the OFP from SimBrief, done");
    await expect(steps[2]).toHaveAttribute("aria-current", "step");
    await expect(steps[2]).toHaveTextContent("FRA → JFK");
    await expect(steps[3]).toHaveTextContent("waiting");
    await expect(canvas.getByRole("status")).toHaveTextContent("Importing the airports and alternates…");
  },
};

export const AwaitingCheckIn: Story = {
  args: { progress: { phase: "running", at: 7, finishing: false } },
  parameters: {
    docs: {
      description: {
        story: "The import ran past every timed stage, so the check-in holds until the server answers.",
      },
    },
  },
};

export const Imported: Story = {
  args: { progress: { phase: "complete" } },
  parameters: {
    docs: {
      description: {
        story: "The server answered. Every stage is done, for a moment, before the flight page opens.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    for (const step of canvas.getAllByRole("listitem")) {
      await expect(step).toHaveTextContent("done");
    }

    await expect(canvas.getByRole("status")).toHaveTextContent("Flight plan imported.");
  },
};

export const RefusedAtAircraft: Story = {
  args: { progress: { phase: "failed", at: 1 } },
  parameters: {
    docs: {
      description: {
        story:
          "The server refused the plan's airline or aircraft. That stage is marked failed and the ones after it go back to waiting; the modal's alert says why.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const steps = within(canvasElement).getAllByRole("listitem");

    await expect(steps[1]).toHaveTextContent("Verifying the operator and aircraft, failed");
    await expect(steps[2]).toHaveTextContent("waiting");
  },
};

export const WithoutPreview: Story = {
  args: {
    steps: simbriefImportSteps(null),
    progress: { phase: "running", at: 3, finishing: false },
  },
  parameters: {
    docs: {
      description: {
        story:
          "The import started before the preview arrived, or the preview failed, so the stages carry no callsign, aircraft or airports.",
      },
    },
  },
};
