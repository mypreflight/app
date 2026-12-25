import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import { AirportTable } from "~/features/airport/components/Table/AirportTable";
import { DataQuality, OsmPullFailureReason } from "~/features/airport/model/airport.model";
import { outlinesOf, settledAirport } from "../../../fixtures/airports";
import { boston, fleetAirports, newYork, philadelphia } from "../../../fixtures/fleet";
import { frankfurt } from "../../../fixtures/frankfurt";
import { withApi } from "../../../support/api";
import { expectEmptyRow } from "../../../support/emptyRow";
import { atWidth, expectPhonePageFits, onPhonePage } from "../../../support/frames";

const failure = { reason: OsmPullFailureReason.Unavailable, failedAt: "2026-12-03T09:00:00.000Z" };

const airports = [
  settledAirport({ ...boston, dataQuality: DataQuality.Flagship }),
  { ...settledAirport({ ...philadelphia, dataQuality: DataQuality.Low }), osmUpdateFailure: failure },
  { ...settledAirport({ ...newYork, dataQuality: DataQuality.High }), awaitsOsmUpdate: true },
  {
    ...settledAirport({ ...frankfurt, dataQuality: DataQuality.Low }),
    awaitsOsmUpdate: true,
    osmUpdateFailure: failure,
  },
];

const onEnrich = fn();

const meta = {
  title: "Operations/Airports/Airport table/Table",
  component: AirportTable,
  decorators: [withApi({ airportService: { fetchOutline: outlinesOf(fleetAirports) } }), atWidth(1124)],
  args: { airports, isLoading: false, onEnrich },
  argTypes: {
    airports: { control: false },
    isLoading: { description: "Dims the rows while the list is read again." },
    onEnrich: { control: false },
  },
  beforeEach: () => {
    onEnrich.mockClear();
  },
  parameters: {
    docs: {
      description: {
        component:
          "Every airport, by name, on the Operations Airports page, which opens on the Low-grade ones, the enrichment backlog. The Data quality filter counts the airports of each grade, and a search looks through every grade, so an airport is never hidden because it's already done. The Import column says where the background read of OpenStreetMap stands: running, trying again after OpenStreetMap was unavailable, or failed, with the day it last tried. Enrich opens the review of OpenStreetMap's data.",
      },
    },
  },
} satisfies Meta<typeof AirportTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EveryImportState: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("4 airports")).toBeVisible();
    await expect(canvas.getByText("None waiting")).toBeVisible();
    await expect(canvas.getByText("Reading OpenStreetMap")).toBeVisible();
    await expect(canvas.getByText("OpenStreetMap was unavailable")).toBeVisible();
    await expect(canvas.getByText("Last tried")).toBeVisible();
  },
};

export const FilteredByQuality: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Data quality/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: /^Low/ }));

    await expect(await canvas.findByText("2 of 4 airports")).toBeVisible();
    await expect(canvas.queryByText("BOS KBOS")).toBeNull();
  },
};

export const SearchLeavesTheBacklog: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Data quality/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: /^Low/ }));
    await userEvent.keyboard("{Escape}");
    await userEvent.type(canvas.getByPlaceholderText("Name, city, IATA or ICAO"), "boston");

    await expect(await canvas.findByText("1 of 4 airports")).toBeVisible();
    await expect(canvas.getByRole("button", { name: /^Data quality/ })).toHaveTextContent("Any quality");
  },
};

export const EveryAirportEnriched: Story = {
  args: { airports: airports.slice(0, 1) },
  play: async ({ canvas, canvasElement }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Data quality/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: /^Low/ }));
    await expectEmptyRow(canvasElement, "Every airport is enriched");
  },
};

export const FoundByCode: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByPlaceholderText("Name, city, IATA or ICAO"), "eddf");
    await expect(await canvas.findByText("1 of 4 airports")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Enrich FRA" }));
    await expect(onEnrich).toHaveBeenCalledTimes(1);
    await expect(onEnrich).toHaveBeenCalledWith(airports[3]);
  },
};

export const NoAirports: Story = {
  args: { airports: [] },
  play: async ({ canvasElement }) => {
    await expectEmptyRow(canvasElement, "Create the first one to plan flights to and from it.");
  },
};

export const Phone: Story = {
  decorators: [onPhonePage(366)],
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("4 airports")).toBeVisible();
    await expectPhonePageFits(canvasElement);
  },
};
