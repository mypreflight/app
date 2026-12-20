import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { LiveFlightList } from "~/features/live-map/components/Panel/LiveFlightList";
import { groupByPhase } from "~/features/live-map/model/calculation/livePhase.calculation";
import { busyLiveFlights, LIVE_FLIGHTS } from "../fixtures/liveMap";

const [, , inTheAir] = LIVE_FLIGHTS;
const MANY = busyLiveFlights(150);

const inPanelScroll: Decorator = (Story) => (
  <div data-live-panel-scroll="" className="h-[32rem] w-[328px] overflow-y-auto">
    <Story />
  </div>
);

const meta = {
  title: "Live map/Flight list",
  component: LiveFlightList,
  decorators: [inPanelScroll],
  args: {
    groups: groupByPhase(LIVE_FLIGHTS),
    selectedId: null,
    onSelect: fn(),
    withHeadings: true,
    resetKey: "list",
  },
  argTypes: { groups: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "The flights in view by phase, as the live map's panel lists them when 60 or fewer are in view, and under an opened phase of the summary. Forty rows show at first and forty more each time the end scrolls near.",
      },
    },
  },
} satisfies Meta<typeof LiveFlightList>;

export default meta;
type Story = StoryObj<typeof meta>;

export const ByPhase: Story = {
  parameters: { docs: { description: { story: "The seeded flights, few enough to list, grouped by phase." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      "At the gate2",
      "In the air2",
      "Taxiing in1",
    ]);
    await userEvent.click(canvas.getByRole("button", { name: /AA4912/ }));
    await expect(args.onSelect).toHaveBeenCalledWith(inTheAir.id);
  },
};

export const WithASelection: Story = {
  args: { selectedId: inTheAir.id },
  parameters: {
    docs: { description: { story: "The flight pinned at the top of the panel stays marked in the list." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: /AA4912/ })).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByRole("button", { name: /LH880/ })).toHaveAttribute("aria-pressed", "false");
  },
};

export const MoreAsYouScroll: Story = {
  args: { groups: groupByPhase(MANY), resetKey: "many" },
  parameters: {
    docs: {
      description: {
        story:
          "More flights than one page, as under an opened phase of a busy summary: the rest come in as the list scrolls.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("listitem")).toHaveLength(40);
    await expect(canvas.getByText("110 more as you scroll")).toBeInTheDocument();
    const scroller = canvasElement.querySelector<HTMLElement>("[data-live-panel-scroll]");
    if (scroller === null) throw new Error("The list is not framed in the panel's scroll");
    scroller.scrollTop = scroller.scrollHeight;
    await waitFor(() => expect(canvas.getAllByRole("listitem").length).toBeGreaterThan(40));
  },
};

export const WithoutHeadings: Story = {
  args: { groups: groupByPhase(LIVE_FLIGHTS.slice(2, 3)), withHeadings: false },
  parameters: {
    docs: { description: { story: "Under an opened phase of the summary, where the phase button is the heading." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("heading")).toBeNull();
    await expect(canvas.getByRole("button", { name: /AA4912/ })).toBeVisible();
  },
};
