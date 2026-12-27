import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { GroundSearch } from "~/features/flight/components/Dashboard/Tracking/Ground/GroundSearch";
import { warsawMap, warsawRecords } from "../../fixtures/warsawAirportMap";
import { atWidth } from "../../support/frames";

const [stand] = warsawRecords.parkingPositions;
const [gate] = warsawRecords.gates;

const meta = {
  title: "Current flight/Tracking/Ground search",
  component: GroundSearch,
  decorators: [
    (Story) => (
      <div className="h-96">
        <Story />
      </div>
    ),
    atWidth(352),
  ],
  args: {
    ground: { records: warsawRecords, map: warsawMap },
    assignedStandId: null,
    onSelectStand: fn(),
    onFound: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "Finds a stand, gate or taxiway on the airport's map. Show moves the map there. On Taxi in a stand can also be selected as the arrival stand; a gate or a taxiway can only be shown.",
      },
    },
  },
} satisfies Meta<typeof GroundSearch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SelectingAStand: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("textbox", { name: "Find a stand, gate or taxiway" }), stand.name);
    await userEvent.click(canvas.getByRole("button", { name: `Select ${stand.name}` }));
    await expect(args.onSelectStand).toHaveBeenCalledWith(stand.id);
    await expect(args.onFound).toHaveBeenLastCalledWith(expect.objectContaining({ key: stand.id }));
  },
};

export const AGateIsOnlyShown: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("textbox"), gate.name);
    const gates = within(canvas.getByRole("region", { name: "Gates" }));
    await expect(gates.queryByRole("button", { name: /^Select/ })).toBeNull();
    await userEvent.click(gates.getByRole("button", { name: `Show ${gate.name} on the map` }));
    await expect(args.onFound).toHaveBeenLastCalledWith(expect.objectContaining({ name: gate.name }));
  },
};

export const TheAssignedStand: Story = {
  args: { assignedStandId: stand.id },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.type(canvas.getByRole("textbox"), stand.name);
    await expect(canvas.getByText("Selected")).toBeVisible();
    const stands = within(canvas.getByRole("region", { name: "Stands" }));
    await userEvent.click(stands.getByRole("button", { name: `Show ${stand.name} on the map` }));
    await expect(canvas.getByRole("button", { name: `${stand.name} is your arrival stand` })).toBeDisabled();
  },
};
