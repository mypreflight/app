import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent } from "storybook/test";
import { type Aircraft, AircraftState } from "~/features/aircraft/model/aircraft.model";
import { FleetTable } from "~/features/operator/components/Table/FleetTable";
import { outlinesOf } from "../../../fixtures/airports";
import { americanAirlines, fleetAirports, n117nn, n724an } from "../../../fixtures/fleet";
import { withApi } from "../../../support/api";
import { expectEmptyRow } from "../../../support/emptyRow";
import { atWidth, expectPhonePageFits, onPhonePage } from "../../../support/frames";

const mismatched: Aircraft = {
  ...n724an,
  id: "mismatched",
  registration: "N725AN",
  currentState: AircraftState.Cruise,
  cabinLayout: n724an.cabinLayout === null ? null : { ...n724an.cabinLayout, id: "aa-321", mismatched: true },
};

const meta = {
  title: "Operations/Operators/Aircraft/Fleet table",
  component: FleetTable,
  decorators: [withApi({ airportService: { fetchOutline: outlinesOf(fleetAirports) } }), atWidth(1124)],
  args: { operator: americanAirlines, aircraft: [mismatched, n724an, n117nn] },
  argTypes: { operator: { control: false }, aircraft: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "An operator's aircraft, by type and registration, on its Fleet page. It marks an aircraft nobody has confirmed yet and a cabin layout drawn for another type, the two things Operations put right here.",
      },
    },
  },
} satisfies Meta<typeof FleetTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Fleet: Story = {
  play: async ({ canvas }) => {
    const registrations = canvas.getAllByRole("link", { name: /^N\d+\w+$/ }).map((link) => link.textContent);
    await expect(registrations).toEqual(["N117NN", "N724AN", "N725AN"]);
    await expect(canvas.getByText("Unconfirmed")).toBeVisible();
    await expect(canvas.getByText("Drawn for another type")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Add aircraft" })).toBeVisible();
  },
};

export const FilteredByCabin: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Cabin layout/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: "Drawn for another type" }));
    await expect(await canvas.findByText("1 of 3 aircraft")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "N725AN" })).toBeVisible();
  },
};

export const FoundUnconfirmed: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByPlaceholderText("Registration, livery, SELCAL"), "unconf");
    await expect(await canvas.findByText("1 of 3 aircraft")).toBeVisible();
  },
};

export const NoAircraft: Story = {
  args: { aircraft: [] },
  play: async ({ canvas, canvasElement }) => {
    await expectEmptyRow(canvasElement, "No aircraft in this fleet");
    await expect(canvas.getByRole("link", { name: "Add aircraft" })).toBeVisible();
  },
};

export const Phone: Story = {
  decorators: [onPhonePage(366)],
  play: async ({ canvasElement }) => {
    await expectPhonePageFits(canvasElement);
  },
};
