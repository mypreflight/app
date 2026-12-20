import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { LiveFlightLabel } from "~/features/live-map/components/Map/LiveFlightLabel";
import { operatorFinUrl } from "~/features/operator/components/OperatorFin";
import { busyLiveFlights, LIVE_FLIGHTS } from "../fixtures/liveMap";

const [, , inTheAir] = LIVE_FLIGHTS;
const [unmarked] = busyLiveFlights(10).filter((flight) => flight.operator.icaoCode === "XMP");

const onMap: Decorator = (Story) => (
  <div className="flex rounded-2xl bg-gray-200 p-6 dark:bg-gray-800">
    <Story />
  </div>
);

const meta = {
  title: "Live map/Flight label",
  component: LiveFlightLabel,
  decorators: [onMap],
  args: { flight: inTheAir, selected: false, onSelect: fn() },
  argTypes: { flight: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "The label beside an aircraft on the live map while the panel lists the flights in view: the tail fin, flight number and registration. Labels that would cover each other, another aircraft or a control are left out.",
      },
    },
  },
} satisfies Meta<typeof LiveFlightLabel>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const label = canvas.getByRole("button", { name: "AA4912, American Airlines, N724AN" });
    await expect(label).toHaveAttribute("aria-pressed", "false");
    await expect(label.querySelector("img")).toHaveAttribute("src", operatorFinUrl("AAL"));
    await userEvent.click(label);
    await expect(args.onSelect).toHaveBeenCalledWith(inTheAir.id);
  },
};

export const Selected: Story = {
  args: { selected: true },
  parameters: { docs: { description: { story: "The label of the flight pinned in the panel." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: /AA4912/ })).toHaveAttribute("aria-pressed", "true");
  },
};

export const WithoutAFin: Story = {
  args: { flight: unmarked },
  parameters: { docs: { description: { story: "An airline the app has no tail fin for: the label carries no fin." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const label = canvas.getByRole("button", { name: new RegExp(`^${unmarked.flightNumber}, Example Air`) });
    await expect(label.querySelector("img")).toBeNull();
  },
};
