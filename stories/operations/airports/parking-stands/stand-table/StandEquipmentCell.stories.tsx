import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { StandEquipmentCell } from "~/features/parking-position/components/Table/StandEquipmentCell";
import {
  BridgeAvailability,
  DeicingCapability,
  FuelingOption,
  GroundUnitAvailability,
  StairsBoarding,
} from "~/features/parking-position/model/parkingPosition.model";
import { frankfurtStand } from "../../../../fixtures/frankfurt";
import { atWidth, onCard } from "../../../../support/frames";

const bare = {
  ...frankfurtStand,
  bridge: BridgeAvailability.No,
  stairs: StairsBoarding.No,
  gpu: GroundUnitAvailability.No,
  pca: GroundUnitAvailability.No,
  fuelingOptions: FuelingOption.None,
  deicing: DeicingCapability.No,
};

const meta = {
  title: "Operations/Airports/Parking stands/Stand table/Equipment",
  component: StandEquipmentCell,
  decorators: [atWidth(376), onCard],
  args: { stand: bare },
  argTypes: { stand: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "What a stand offers, each piece in its own fixed place, so a column of stands compares at a glance. A dash holds the place of what the stand lacks.",
      },
    },
  },
} satisfies Meta<typeof StandEquipmentCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SomeEquipment: Story = {
  args: { stand: { ...bare, bridge: BridgeAvailability.Yes, fuelingOptions: FuelingOption.Hydrant } },
  play: async ({ canvas }) => {
    await expect(canvas.getAllByRole("listitem").map((item) => item.textContent)).toEqual(["Bridge", "Fuel"]);
  },
};

export const NothingRecorded: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("No equipment recorded")).toBeVisible();
  },
};
