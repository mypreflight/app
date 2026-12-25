import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, screen, userEvent, waitFor } from "storybook/test";
import { FlightTable } from "~/features/flight/components/Table/FlightTable";
import { type Flight, FlightPhase, FlightServiceType, FlightStatus } from "~/features/flight/model/flight.model";
import type { FlightPage } from "~/features/flight/model/flightListQuery.model";
import { toIsoDate } from "~/shared/lib/date";
import { airportMarker, outlinesOf } from "../../../fixtures/airports";
import { alanDoe, fleetAirports, michaelDoe } from "../../../fixtures/fleet";
import { type FlightFixtureOptions, flightFixture } from "../../../fixtures/flights";
import { withApi } from "../../../support/api";
import { expectEmptyRow } from "../../../support/emptyRow";
import { atWidth, expectPhonePageFits, onPhonePage } from "../../../support/frames";
import { withDataRefresh } from "../../../support/refresh";

type Changes = Partial<
  Pick<Flight, "id" | "flightNumber" | "pilot" | "hasActiveEmergency" | "isOffBlockDelayed" | "isFlightDiverted">
>;

function flight(options: FlightFixtureOptions, changes: Changes): Flight {
  return Object.assign(flightFixture(options), { isOffBlockDelayed: false }, changes);
}

const captain = { id: alanDoe.id, name: alanDoe.name, pilotLicenseId: "UK-34560", totalFlightTime: 5400 };

const FLIGHTS = [
  flight(
    { status: FlightStatus.InCruise, delayMinutes: 10 },
    { id: "one", flightNumber: "AA4912", pilot: captain, hasActiveEmergency: true },
  ),
  flight(
    { status: FlightStatus.BoardingStarted, route: "longHaul", serviceType: FlightServiceType.Cargo },
    { id: "two", flightNumber: "AA2021", pilot: captain },
  ),
  flight(
    { status: FlightStatus.OnBlock },
    { id: "three", flightNumber: "AA4916", pilot: captain, isOffBlockDelayed: true },
  ),
];

const PLANS = [
  flight({ status: FlightStatus.Created }, { id: "four", flightNumber: "AA4905", pilot: null }),
  flight({ status: FlightStatus.Ready }, { id: "five", flightNumber: "AA4906", pilot: null }),
  flight({ status: FlightStatus.Ready }, { id: "six", flightNumber: "AA4907", pilot: captain }),
];

const pageOf = (flights: Flight[]) => async (): Promise<FlightPage> => ({ flights, totalCount: flights.length });

const fetchFlightPage = fn((_: URLSearchParams) => pageOf(FLIGHTS)());
const failing = fn(async (): Promise<FlightPage> => {
  throw new Error("The API is unavailable.");
});
const fetchUserByLicenseId = fn(async () => michaelDoe);
const fetchUserByEmail = fn(async () => michaelDoe);

const airportService = {
  fetchMarkers: async () => fleetAirports.map(airportMarker),
  fetchOutline: outlinesOf(fleetAirports),
};

function lastRequest(): URLSearchParams {
  const call = fetchFlightPage.mock.lastCall;
  if (call === undefined) throw new Error("No flights were requested");

  return call[0];
}

let heldPage = Promise.withResolvers<FlightPage>();
const fetchHeldPage = () => heldPage.promise;

const meta = {
  title: "Operations/Flight/Flight table/Table",
  component: FlightTable,
  decorators: [
    withApi({
      airportService,
      flightService: { fetchFlightPage },
      userService: { fetchUserByLicenseId, fetchUserByEmail },
    }),
    atWidth(1124),
    withDataRefresh,
  ],
  args: {
    phase: FlightPhase.Ongoing,
  },
  argTypes: {
    phase: { description: "Which of the three pages it lists: flight plans, current flights or flight history." },
  },
  beforeEach: () => {
    heldPage = Promise.withResolvers<FlightPage>();
    fetchFlightPage.mockClear();
  },
  parameters: {
    docs: {
      description: {
        component:
          "The table on the Flight plans, Current flights and Flight history pages. It lists 20 flights at a time by scheduled off-block, newest first, under a heading for each UTC day; the switch in the Date filter turns the headings off. The API filters and pages, so a filter covers every flight of the page's phase. The Captain filter offers the pilots of the flights seen so far and finds any other by a whole licence ID or email address, because there is no list of pilots to choose from.",
      },
    },
  },
} satisfies Meta<typeof FlightTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CurrentFlights: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("3 flights")).toBeVisible();
    await expect(canvas.getByText("Emergency")).toBeVisible();
    await expect(canvas.getByText("Delayed")).toBeVisible();
    await expect(canvas.getByText("Loading in progress")).toBeVisible();
    await expect(canvas.getAllByRole("rowheader").length).toBeGreaterThan(0);
    await expect(lastRequest().toString()).toBe("phase=ongoing&page=1&limit=20&order=desc");
  },
};

export const FlightPlans: Story = {
  args: { phase: FlightPhase.Upcoming },
  decorators: [withApi({ airportService, flightService: { fetchFlightPage: pageOf(PLANS) } })],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Not released yet")).toBeVisible();
    await expect(canvas.getByText("Needs a captain")).toBeVisible();
    await expect(canvas.getByText("Waiting for check-in")).toBeVisible();
  },
};

export const FilteredByAirportAndStatus: Story = {
  play: async ({ canvas }) => {
    await canvas.findByText("3 flights");
    await userEvent.click(canvas.getByRole("button", { name: /^From/ }));
    await userEvent.type(await screen.findByPlaceholderText("City, name or code"), "bos");
    await userEvent.click(await screen.findByRole("checkbox", { name: /BOS/ }));
    await userEvent.keyboard("{Escape}");
    await userEvent.click(canvas.getByRole("button", { name: /^Status/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: "In cruise" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Emergency" }));

    await waitFor(() => expect(lastRequest().getAll("status")).toEqual(["in_cruise", "emergency"]));
    await expect(lastRequest().getAll("departure")).toEqual([fleetAirports[0].id]);
  },
};

export const CaptainFoundByLicense: Story = {
  args: { phase: FlightPhase.Upcoming },
  play: async ({ canvas }) => {
    await canvas.findByText("3 flights");
    await userEvent.click(canvas.getByRole("button", { name: /^Captain/ }));
    await expect(await screen.findByRole("checkbox", { name: /Alan Doe/ })).toBeInTheDocument();
    await expect(screen.queryByRole("checkbox", { name: /Michael Doe/ })).toBeNull();

    await userEvent.type(screen.getByPlaceholderText("Name, licence ID or email"), "UK-98540");
    await userEvent.click(await screen.findByRole("checkbox", { name: /Michael Doe/ }));

    await expect(fetchUserByLicenseId).toHaveBeenLastCalledWith("UK-98540");
    await waitFor(() => expect(lastRequest().getAll("captain")).toEqual([michaelDoe.id]));
  },
};

export const CaptainFoundByEmail: Story = {
  args: { phase: FlightPhase.Upcoming },
  play: async ({ canvas }) => {
    await canvas.findByText("3 flights");
    await userEvent.click(canvas.getByRole("button", { name: /^Captain/ }));
    await userEvent.type(await screen.findByPlaceholderText("Name, licence ID or email"), "michael.doe@example.com");
    await userEvent.click(await screen.findByRole("checkbox", { name: /Michael Doe/ }));

    await expect(fetchUserByEmail).toHaveBeenLastCalledWith("michael.doe@example.com");
    await waitFor(() => expect(lastRequest().getAll("captain")).toEqual([michaelDoe.id]));
  },
};

export const FilteredByDay: Story = {
  play: async ({ canvas }) => {
    await canvas.findByText("3 flights");
    await userEvent.click(canvas.getByRole("button", { name: /^Date/ }));
    const fourth = await screen.findByRole("button", { name: /^4 / });
    await userEvent.click(fourth);

    const day = toIsoDate(new Date()).replace(/\d{2}$/, "04");
    await waitFor(() => expect(lastRequest().get("scheduledFrom")).toBe(day));
    await expect(lastRequest().get("scheduledTo")).toBe(day);
  },
};

export const WithoutDayHeadings: Story = {
  play: async ({ canvas }) => {
    await canvas.findByText("3 flights");
    await userEvent.click(canvas.getByRole("button", { name: /^Date/ }));
    await userEvent.click(await screen.findByRole("switch", { name: "Group by day" }));

    await waitFor(() => expect(canvas.queryAllByRole("rowheader")).toHaveLength(0));
  },
};

export const NoFlights: Story = {
  decorators: [withApi({ airportService, flightService: { fetchFlightPage: pageOf([]) } })],
  play: async ({ canvas, canvasElement }) => {
    await expectEmptyRow(canvasElement, "No flights under way");
    await expect(canvas.getByText("No flights")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Open Flight plans" })).toHaveAttribute("href", "/flights");
    await expect(canvas.getByRole("button", { name: /^Status/ })).toBeVisible();
  },
};

export const NoFlightPlans: Story = {
  args: { phase: FlightPhase.Upcoming },
  decorators: [withApi({ airportService, flightService: { fetchFlightPage: pageOf([]) } })],
  play: async ({ canvasElement }) => {
    await expectEmptyRow(canvasElement, "No flights planned");
  },
};

export const NoFinishedFlights: Story = {
  args: { phase: FlightPhase.Finished },
  decorators: [withApi({ airportService, flightService: { fetchFlightPage: pageOf([]) } })],
  play: async ({ canvasElement }) => {
    await expectEmptyRow(canvasElement, "No finished flights");
  },
};

export const EmptyWithoutAJump: Story = {
  decorators: [withApi({ airportService, flightService: { fetchFlightPage: fetchHeldPage } })],
  play: async ({ canvas, canvasElement }) => {
    const region = canvas.getByRole("region");
    const table = canvas.getByRole("table");
    const height = region.getBoundingClientRect().height;
    await expect(region).toHaveAttribute("aria-busy", "true");
    await expect(canvas.getByText("Loading…")).toBeVisible();

    heldPage.resolve({ flights: [], totalCount: 0 });

    await expectEmptyRow(canvasElement, "No flights under way");
    await expect(canvas.getByRole("table")).toBe(table);
    await expect(region.getBoundingClientRect().height).toBe(height);
  },
};

export const EmptyWithoutAJumpOnAPhone: Story = {
  ...EmptyWithoutAJump,
  decorators: [onPhonePage(366), withApi({ airportService, flightService: { fetchFlightPage: fetchHeldPage } })],
  play: async ({ canvas, canvasElement }) => {
    const region = canvas.getByRole("region");
    await waitFor(() => expect(canvas.queryByRole("table")).toBeNull());
    const height = region.getBoundingClientRect().height;

    heldPage.resolve({ flights: [], totalCount: 0 });

    await expectEmptyRow(canvasElement, "No flights under way");
    await expect(region.getBoundingClientRect().height).toBe(height);
    await expectPhonePageFits(canvasElement);
  },
};

export const Failed: Story = {
  decorators: [withApi({ airportService, flightService: { fetchFlightPage: failing } })],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Flights could not be retrieved.")).toBeVisible();
    failing.mockClear();
    await userEvent.click(canvas.getByRole("button", { name: /again/i }));
    await expect(failing).toHaveBeenCalledTimes(1);
  },
};

export const Phone: Story = {
  decorators: [onPhonePage(366)],
  play: async ({ canvas, canvasElement }) => {
    await expect(await canvas.findByText("3 flights")).toBeVisible();
    await expectPhonePageFits(canvasElement);
  },
};
