import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { fitOutline } from "~/features/airport/model/calculation/outlineFit.calculation";
import { LOCATOR_HEIGHT, LOCATOR_WIDTH, StandLocator } from "~/features/parking-position/components/Table/StandLocator";
import { onCard } from "../../../../support/frames";

const outline = fitOutline(
  [
    { latitude: 50.05, longitude: 8.53 },
    { latitude: 50.05, longitude: 8.6 },
    { latitude: 50.02, longitude: 8.58 },
    { latitude: 50.02, longitude: 8.53 },
  ],
  LOCATOR_WIDTH,
  LOCATOR_HEIGHT,
  2,
);

const meta = {
  title: "Operations/Airports/Parking stands/Stand table/Locator",
  component: StandLocator,
  decorators: [onCard],
  args: { outline, at: { latitude: 50.03, longitude: 8.57 } },
  argTypes: { outline: { control: false }, at: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "Where on the airport a stand is: a dot on the airport's outline. A stand without a position keeps the outline alone.",
      },
    },
  },
} satisfies Meta<typeof StandLocator>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Placed: Story = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("circle")).toBeVisible();
  },
};

export const NoPosition: Story = {
  args: { at: null },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("path")).toBeVisible();
    await expect(canvasElement.querySelector("circle")).toBeNull();
  },
};
