import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, screen, userEvent } from "storybook/test";
import { StandTable } from "~/features/parking-position/components/Table/StandTable";
import {
  BridgeAvailability,
  DeicingCapability,
  FuelingOption,
  GateLocation,
  GroundUnitAvailability,
  type ParkingPosition,
  StairsBoarding,
} from "~/features/parking-position/model/parkingPosition.model";
import { boston } from "../../../../fixtures/fleet";
import { frankfurtStand, frankfurtTerminals } from "../../../../fixtures/frankfurt";
import { expectEmptyRow } from "../../../../support/emptyRow";
import { atWidth, expectPhonePageFits, onPhonePage } from "../../../../support/frames";

const bare: ParkingPosition = {
  ...frankfurtStand,
  id: "bare",
  name: "C 2",
  terminalId: frankfurtTerminals[0].id,
  location: GateLocation.Remote,
  bridge: BridgeAvailability.No,
  stairs: StairsBoarding.No,
  gpu: GroundUnitAvailability.No,
  pca: GroundUnitAvailability.No,
  fuelingOptions: FuelingOption.None,
  deicing: DeicingCapability.No,
  maxWingspan: null,
  coordinates: boston.location,
};

const bridged: ParkingPosition = {
  ...bare,
  id: "bridged",
  name: "C 10",
  location: GateLocation.Gate,
  bridge: BridgeAvailability.Yes,
  gpu: GroundUnitAvailability.Bridge,
  maxWingspan: 65,
};

const powered: ParkingPosition = {
  ...bare,
  id: "powered",
  name: "C 9",
  gpu: GroundUnitAvailability.Standalone,
  fuelingOptions: FuelingOption.Hydrant,
};

const onRemove = fn();

const meta = {
  title: "Operations/Airports/Parking stands/Stand table/Table",
  component: StandTable,
  decorators: [atWidth(1124)],
  args: { airport: boston, stands: [bridged, powered, bare], terminals: frankfurtTerminals, onRemove },
  argTypes: {
    airport: { control: false },
    stands: { control: false },
    terminals: { control: false },
    onRemove: { control: false },
  },
  beforeEach: () => {
    onRemove.mockClear();
  },
  parameters: {
    docs: {
      description: {
        component:
          "Every stand of an airport, for Operations, in the order the stands are numbered, each placed on the airport's outline. The equipment sits in fixed places, so a column of stands compares at a glance. Choosing several pieces of equipment lists only the stands that have all of them. A row opens the stand to edit.",
      },
    },
  },
} satisfies Meta<typeof StandTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InStandOrder: Story = {
  play: async ({ canvas }) => {
    const names = canvas.getAllByRole("link", { name: /^C\d+$/ }).map((link) => link.textContent);
    await expect(names).toEqual(["C2", "C9", "C10"]);
    await expect(canvas.getByText("No equipment recorded")).toBeVisible();
    await expect(canvas.getByText("65 m")).toBeVisible();
  },
};

export const FilteredByEquipment: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Equipment/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: /Ground power/ }));
    await expect(await canvas.findByText("2 of 3 stands")).toBeVisible();

    await userEvent.click(screen.getByRole("checkbox", { name: /Air bridge/ }));
    await expect(await canvas.findByText("1 of 3 stands")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Edit parking stand C10" })).toHaveAttribute(
      "href",
      expect.stringContaining("/bridged/edit?equipment=gpu&equipment=bridge"),
    );
  },
};

export const Removes: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: "Remove parking stand C9" }));
    await expect(onRemove).toHaveBeenCalledTimes(1);
    await expect(onRemove).toHaveBeenCalledWith(powered);
  },
};

export const NoStands: Story = {
  args: { stands: [] },
  play: async ({ canvas, canvasElement }) => {
    await expectEmptyRow(canvasElement, "No parking stands");
    await expect(canvas.getByRole("link", { name: "Add parking stand" })).toBeVisible();
  },
};

export const NoTerminals: Story = {
  args: { stands: [], terminals: [] },
  play: async ({ canvas, canvasElement }) => {
    await expectEmptyRow(canvasElement, "No terminals to add stands to");
    await expect(canvas.getByRole("link", { name: "Open Terminals" })).toBeVisible();
    await expect(canvas.queryByRole("link", { name: "Add parking stand" })).toBeNull();
  },
};

export const Phone: Story = {
  decorators: [onPhonePage(366)],
  play: async ({ canvasElement }) => {
    await expectPhonePageFits(canvasElement);
  },
};
