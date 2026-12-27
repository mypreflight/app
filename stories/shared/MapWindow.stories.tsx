import type { Meta, StoryObj } from "@storybook/react-vite";
import { LuArrowLeft, LuArrowRight } from "react-icons/lu";
import { expect, fn, userEvent, within } from "storybook/test";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { MAP_WINDOW_RULE, MapWindow, MapWindowAction } from "~/shared/ui/Map/MapWindow";
import { atWidth } from "../support/frames";

const meta = {
  title: "Shared/Map/Window",
  component: MapWindow,
  decorators: [atWidth(352)],
  args: {
    label: "Shannon",
    title: "Shannon",
    subtitle: "EINN · SNN Shannon, Ireland",
    closeLabel: "Close the airport",
    onClose: fn(),
    children: (
      <div className={MAP_WINDOW_RULE}>
        <FigureLabel>METAR</FigureLabel>
        <p className="mt-1 font-mono text-sm text-gray-900 dark:text-white">
          EINN 281030Z 24012KT 9999 SCT030 09/05 Q1012
        </p>
      </div>
    ),
  },
  argTypes: { children: { control: false }, actions: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "What a point on a map opens, at the top left under the search: an airport or a waypoint. The header stays while the rest scrolls, and Escape closes it.",
      },
    },
  },
} satisfies Meta<typeof MapWindow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("region", { name: "Shannon" })).toHaveFocus();
    await userEvent.keyboard("{Escape}");
    await userEvent.click(canvas.getByRole("button", { name: "Close the airport" }));
    await expect(args.onClose).toHaveBeenCalledTimes(2);
  },
};

export const WithActions: Story = {
  args: {
    actions: (
      <>
        <MapWindowAction label="Previous" icon={LuArrowLeft} onClick={fn()} />
        <MapWindowAction label="Next" icon={LuArrowRight} />
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Previous" })).toBeEnabled();
    await expect(canvas.getByRole("button", { name: "Next" })).toBeDisabled();
  },
};
