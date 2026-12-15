import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { CabinClass } from "~/features/cabin-layout/model/cabinLayout.model";
import { type Flight, FlightStatus } from "~/features/flight";
import { FinalLoadsheetReviewModal } from "~/features/flight/components/Modal/FinalLoadsheetReviewModal";
import { type SeatOverflow, seatOverflow } from "~/features/flight/model/calculation/loadsheets.calculation";
import type { FlightLoadsheet } from "~/features/flight/model/flight.model";
import { natLoadsheets } from "../../fixtures/briefing";
import { flightFixture } from "../../fixtures/flights";

type ReviewArgs = {
  flight: Flight;
  loadsheet: FlightLoadsheet;
  overflow: SeatOverflow | null;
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
const splitByCabin: FlightLoadsheet = {
  ...fromOperations,
  passengersByCabin: {
    [CabinClass.First]: 8,
    [CabinClass.Business]: 76,
    [CabinClass.PremiumEconomy]: 32,
    [CabinClass.Economy]: 232,
  },
};
const SMALLER_CABIN = {
  totalSeats: 300,
  cabins: [
    { cabin: CabinClass.Business, seats: 48 },
    { cabin: CabinClass.Economy, seats: 252 },
  ],
};
const SMALLER_BUSINESS = {
  totalSeats: 400,
  cabins: [
    { cabin: CabinClass.First, seats: 8 },
    { cabin: CabinClass.Business, seats: 60 },
    { cabin: CabinClass.PremiumEconomy, seats: 40 },
    { cabin: CabinClass.Economy, seats: 292 },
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
    overflow: null,
    accept: fn(),
    edit: fn(),
    cancel: fn(),
  },
  argTypes: {
    flight: { control: false },
    loadsheet: { control: false },
    overflow: { control: false },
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

Accept is off while the loadsheet plans more passengers than the cabin the manifest is drawn on has seats, in all or in
one cabin, and the dialog says so: the pilot edits it instead.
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
  args: { loadsheet: issuedBy(PILOT.id) },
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
  args: { overflow: seatOverflow(fromOperations, SMALLER_CABIN) },
  parameters: {
    docs: {
      description: {
        story:
          "Operations regenerated the manifest against a smaller cabin, and the loadsheet still plans every passenger. Accept is off until the pilot edits it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement);
    await expect(dialog.getByText(/the cabin has/)).toHaveTextContent(
      "The loadsheet plans 348 passengers and the cabin has 300 seats. Edit it to finish boarding.",
    );
    await expect(dialog.getByRole("button", { name: /Accept/ })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: "Edit" })).toBeEnabled();
  },
};

export const MorePassengersThanOneCabinSeats: Story = {
  args: { loadsheet: splitByCabin, overflow: seatOverflow(splitByCabin, SMALLER_BUSINESS) },
  parameters: {
    docs: {
      description: {
        story:
          "The cabin has seats for everyone, but the loadsheet puts more passengers in business than it has seats.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement);
    await expect(dialog.getByText(/which has/)).toHaveTextContent(
      "The loadsheet plans 76 passengers in business, which has 60 seats. Edit it to finish boarding.",
    );
    await expect(dialog.getByRole("button", { name: /Accept/ })).toBeDisabled();
  },
};
