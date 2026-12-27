import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent, waitFor } from "storybook/test";
import { MovementTable } from "~/features/aircraft/components/Table/MovementTable";
import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import { airportMarker, outlinesOf } from "../../../../fixtures/airports";
import { alanDoe, fleetAirports, n724an } from "../../../../fixtures/fleet";
import { flightFixture } from "../../../../fixtures/flights";
import { repositions } from "../../../../fixtures/movements";
import { withApi } from "../../../../support/api";
import { expectEmptyRow } from "../../../../support/emptyRow";
import { atWidth, expectPhonePageFits, onPhonePage } from "../../../../support/frames";

const captain = { id: alanDoe.id, name: alanDoe.name, pilotLicenseId: "UK-34560", totalFlightTime: 5400 };

const FLIGHTS: Flight[] = [
  Object.assign(flightFixture({ status: FlightStatus.Ready }), { id: "next", flightNumber: "AA4918", pilot: captain }),
  Object.assign(flightFixture({ status: FlightStatus.Closed, delayMinutes: 5 }), {
    id: "flown",
    flightNumber: "AA4917",
    pilot: captain,
    isOffBlockDelayed: false,
  }),
];

const airportService = {
  fetchMarkers: async () => fleetAirports.map(airportMarker),
  fetchOutline: outlinesOf(fleetAirports),
};

const answering = (fetchFlownBy: () => Promise<Flight[]>) =>
  withApi({ airportService, flightService: { fetchFlownBy } });

let attempts = 0;

const meta = {
  title: "Operations/Operators/Aircraft/Movement table/Table",
  component: MovementTable,
  decorators: [answering(async () => FLIGHTS), atWidth(747)],
  args: { aircraftId: n724an.id, repositions },
  argTypes: { aircraftId: { control: false }, repositions: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "Everywhere an aircraft has been and is planned to go, newest first: its flights, and the repositions between them, which explain why a flight leaves from an airport the aircraft never landed at. A flight's row opens the flight. A reposition has no page, so its row is not a link; it shows a dashed line with the distance, and whether Operations moved the aircraft or it was moved at check-in.",
      },
    },
  },
} satisfies Meta<typeof MovementTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FlightsAndRepositions: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("4 movements")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "AA4917" })).toHaveAttribute("href", "/flights/flown/overview");
    await expect(canvas.getByText("By Operations")).toBeVisible();
    await expect(canvas.getByText("At check-in")).toBeVisible();

    const reposition = canvas.getByText("By Operations").closest("tr");
    await expect(reposition?.querySelector('a[href^="/flights/"]')).toBeNull();
  },
};

export const RepositionedAtALateCheckIn: Story = {
  play: async ({ canvas }) => {
    await canvas.findByText("4 movements");
    const rows = canvas.getAllByRole("row").slice(1);
    const flown = rows.findIndex((row) => row.textContent?.includes("AA4917"));

    await expect(rows[flown + 1]).toHaveTextContent("At check-in");
  },
};

export const FromAPastYear: Story = {
  args: {
    repositions: [
      { ...repositions[0], id: "this-year", createdAt: new Date().toISOString() },
      { ...repositions[0], id: "past-year", createdAt: "2024-03-14T10:00:00.000Z" },
    ],
  },
  play: async ({ canvas }) => {
    await canvas.findByText("4 movements");
    const [thisYear, pastYear] = canvas.getAllByText("By Operations").map((text) => text.closest("tr"));

    await expect(pastYear?.textContent?.match(/2024/g)).toHaveLength(1);
    await expect(thisYear).not.toHaveTextContent(String(new Date().getUTCFullYear()));
  },
};

export const FlightsOnly: Story = {
  args: { repositions: [] },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("2 flights")).toBeVisible();
  },
};

export const FoundByPilot: Story = {
  play: async ({ canvas }) => {
    await canvas.findByText("4 movements");
    await userEvent.type(canvas.getByPlaceholderText("No. or pilot"), alanDoe.name);
    await expect(await canvas.findByText("2 of 4 movements")).toBeVisible();
  },
};

export const OnlyRepositions: Story = {
  play: async ({ canvas }) => {
    await canvas.findByText("4 movements");
    await userEvent.click(canvas.getByRole("button", { name: /^Status/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: "Repositioned" }));
    await expect(await canvas.findByText("2 of 4 movements")).toBeVisible();
    await waitFor(() => expect(canvas.queryByText("AA4917")).toBeNull());
  },
};

export const NoFlights: Story = {
  args: { repositions: [] },
  decorators: [answering(async () => [])],
  play: async ({ canvasElement }) => {
    await expectEmptyRow(canvasElement, "A flight appears here as soon as it is planned on this aircraft.");
  },
};

export const FailedAndRetried: Story = {
  beforeEach: () => {
    attempts = 0;
  },
  decorators: [
    answering(async () => {
      attempts += 1;
      if (attempts === 1) throw new Error("The API is unavailable.");

      return FLIGHTS;
    }),
  ],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Flights could not be retrieved.")).toBeVisible();
    await userEvent.click(canvas.getByRole("button"));
    await expect(await canvas.findByText("4 movements")).toBeVisible();
  },
};

export const Phone: Story = {
  decorators: [onPhonePage(366)],
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByText("4 movements");
    await expectPhonePageFits(canvasElement);
  },
};
