import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import { RotationTable } from "~/features/rotation/components/Table/RotationTable";
import { type Rotation, RotationStatus } from "~/features/rotation/model/rotation.model";
import { airportMarker, outlinesOf } from "../../../../fixtures/airports";
import { alanDoe, americanAirlines, fleetAirports, rotationFixture, shuttleLegs } from "../../../../fixtures/fleet";
import { withApi } from "../../../../support/api";
import { expectEmptyRow } from "../../../../support/emptyRow";
import { atWidth, expectPhonePageFits, onPhonePage } from "../../../../support/frames";
import { onPage } from "../../../../support/navigation";

function named(rotation: Rotation, id: string, name: string): Rotation {
  return Object.assign(rotation, { id, name });
}

const rotations = [
  rotationFixture({ status: RotationStatus.Ready }),
  named(rotationFixture({ legs: [shuttleLegs[0], shuttleLegs[2]] }), "broken", "Broken shuttle"),
  named(rotationFixture({ legs: [], status: RotationStatus.Draft }), "empty", "Empty rotation"),
];

const onCreate = fn();

const meta = {
  title: "Operations/Operators/Rotations/Rotation table/Table",
  component: RotationTable,
  decorators: [
    withApi({
      airportService: {
        fetchMarkers: async () => fleetAirports.map(airportMarker),
        fetchOutline: outlinesOf(fleetAirports),
      },
    }),
    atWidth(1124),
  ],
  args: { operatorId: americanAirlines.id, rotations, pilotNames: { [alanDoe.id]: alanDoe.name }, onCreate },
  argTypes: {
    operatorId: { control: false },
    rotations: { control: false },
    pilotNames: { control: false },
    onCreate: { control: false },
  },
  beforeEach: () => {
    onCreate.mockClear();
  },
  parameters: {
    docs: {
      description: {
        component:
          "An operator's rotations of every status, latest first, with a rotation that has no legs yet above them. The route names each leg's flight, breaks where a leg starts at another airport than the one before it ended, and the status says so. The Dates filter finds a rotation with any leg on the chosen days.",
      },
    },
  },
} satisfies Meta<typeof RotationTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EveryRotation: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("3 rotations")).toBeVisible();
    await expect(canvas.getByText("No legs yet")).toBeVisible();
    await expect(canvas.getAllByText("Legs don’t connect")).toHaveLength(1);
    await userEvent.click(canvas.getByRole("button", { name: "Create rotation" }));
    await expect(onCreate).toHaveBeenCalledTimes(1);
  },
};

export const FoundByFlightNumber: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByPlaceholderText("Name or flight number"), "aa4913");
    await expect(await canvas.findByText("1 of 3 rotations")).toBeVisible();
  },
};

export const FilteredByStatus: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Status/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: "Draft" }));
    await expect(await canvas.findByText("2 of 3 rotations")).toBeVisible();
  },
};

export const FilteredByAirport: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Route/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: /PHL/ }));
    await expect(await canvas.findByText("2 of 3 rotations")).toBeVisible();
  },
};

export const FilteredByDate: Story = {
  decorators: [onPage("/rotations?from=2026-12-16&to=2026-12-16")],
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("2 of 3 rotations")).toBeVisible();
    await expect(canvas.getByRole("button", { name: /^Dates/ })).toHaveTextContent("16DEC");
  },
};

export const NoRotations: Story = {
  args: { rotations: [] },
  play: async ({ canvas, canvasElement }) => {
    await expectEmptyRow(canvasElement, "Create a rotation to give one pilot several flights in a row.");
    await expect(canvas.getByRole("button", { name: "Create rotation" })).toBeVisible();
  },
};

export const Phone: Story = {
  decorators: [onPhonePage(366)],
  play: async ({ canvasElement }) => {
    await expectPhonePageFits(canvasElement);
  },
};
