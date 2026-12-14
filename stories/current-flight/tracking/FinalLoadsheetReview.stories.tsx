import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { CabinClass } from "~/features/cabin-layout/model/cabinLayout.model";
import { type Flight, FlightStatus } from "~/features/flight";
import { FinalLoadsheetReviewModal } from "~/features/flight/components/Modal/FinalLoadsheetReviewModal";
import { seatedLoadsheet } from "~/features/flight/model/calculation/loadsheets.calculation";
import type { FlightLoadsheet, Loadsheet } from "~/features/flight/model/flight.model";
import { natLoadsheets } from "../../fixtures/briefing";
import { flightFixture } from "../../fixtures/flights";

type ReviewArgs = {
  flight: Flight;
  loadsheet: FlightLoadsheet;
  seated: Loadsheet;
  accept: () => void;
  edit: () => void;
  cancel: () => void;
};

const PILOT = { id: "fcf6f4bc-290d-43a9-843c-409cd47e143d", name: "Rick Doe", pilotLicenseId: "", totalFlightTime: 0 };
const OPERATIONS = "721ab705-8608-4386-86b4-2f391a3655a7";

function boardingFlight(): Flight {
  const flight = flightFixture({ status: FlightStatus.BoardingStarted });
  flight.pilot = PILOT;
  return flight;
}

function issuedBy(issuedById: string): FlightLoadsheet {
  return {
    ...(natLoadsheets.preliminary as FlightLoadsheet),
    revision: 3,
    issuedById,
    issuedAt: new Date(Date.now() - 25 * 60 * 1000),
  };
}

const fromOperations = issuedBy(OPERATIONS);
const SMALLER_CABIN = {
  totalSeats: 300,
  cabins: [
    { cabin: CabinClass.Business, seats: 48 },
    { cabin: CabinClass.Economy, seats: 252 },
  ],
};

async function openedDialog(canvasElement: HTMLElement) {
  const page = canvasElement.ownerDocument;
  const body = within(page.body);
  const dialog = await body.findByRole("dialog");
  await waitFor(() => expect(dialog.contains(page.activeElement)).toBe(true), { timeout: 3000 });
  return body;
}

const meta = {
  title: "Current flight/Tracking/Final loadsheet review",
  component: FinalLoadsheetReviewModal,
  args: {
    flight: boardingFlight(),
    loadsheet: fromOperations,
    seated: fromOperations,
    accept: fn(),
    edit: fn(),
    cancel: fn(),
  },
  argTypes: {
    flight: { control: false },
    loadsheet: { control: false },
    seated: { control: false },
    accept: { control: false },
    edit: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Finish boarding on the Tracking page's next step, for the captain, once boarding has started and the flight
has a preliminary loadsheet. It shows the latest one as the final loadsheet from the airline's operations.

- **Accept** goes through the three crosschecked steps, payload, final fuel and notification to captain, with each
  figure as issued and locked. That revision becomes the final loadsheet, issued by whoever issued it.
- **Edit** goes through the same three steps with the figures pre-filled from that revision and open to change. What the
  pilot confirms becomes the final, issued by the pilot.
`,
      },
    },
  },
} satisfies Meta<ReviewArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FromOperations: Story = {
  parameters: {
    docs: { description: { story: "Operations issued the latest loadsheet, and every passenger has a seat." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement);
    await expect(dialog.getByText(/Operations issued this loadsheet as the final one/)).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("button", { name: "Edit" }));
    await expect(args.edit).toHaveBeenCalled();
  },
};

export const FromOwnPlan: Story = {
  args: { loadsheet: issuedBy(PILOT.id), seated: issuedBy(PILOT.id) },
  parameters: {
    docs: {
      description: {
        story: "The pilot imported the flight from SimBrief and nobody changed the loadsheet since.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement);
    await expect(dialog.getByText(/This is the loadsheet from your flight plan/)).toBeInTheDocument();
  },
};

export const MorePassengersThanSeats: Story = {
  args: { seated: seatedLoadsheet(fromOperations, SMALLER_CABIN) },
  parameters: {
    docs: {
      description: {
        story:
          "Operations regenerated the manifest against a smaller cabin. The final names no more passengers than the seats and keeps the weights as issued.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement);
    await expect(dialog.getByText(/keeps the weights as issued/)).toBeInTheDocument();
  },
};
