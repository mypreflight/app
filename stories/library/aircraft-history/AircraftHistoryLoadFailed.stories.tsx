import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { AircraftHistoryLoadFailed } from "~/features/aircraft/components/History/AircraftHistoryLoadFailed";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Library/Aircraft history/Load failed",
  component: AircraftHistoryLoadFailed,
  decorators: [atWidth(724)],
  args: { title: "Your aircraft history could not be loaded", onRetry: fn() },
  argTypes: {
    title: { description: "What could not be loaded." },
    onRetry: { description: "Asks for it again." },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Aircraft history or an aircraft's page when a request failed: what is missing and a Try again button, never an empty list.",
      },
    },
  },
} satisfies Meta<typeof AircraftHistoryLoadFailed>;

export default meta;

type Story = StoryObj<typeof meta>;

export const HistoryFailed: Story = {
  parameters: { docs: { description: { story: "The history itself couldn't be loaded." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("alert")).toHaveTextContent("Check your connection, then try again.");
    await userEvent.click(canvas.getByRole("button", { name: "Try again" }));
    await expect(args.onRetry).toHaveBeenCalledOnce();
  },
};

export const DetailsFailed: Story = {
  args: { title: "N728AN’s specifications and hold could not be loaded" },
  parameters: {
    docs: {
      description: { story: "On an aircraft's page, when its specifications and hold couldn't be loaded." },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("N728AN’s specifications and hold could not be loaded")).toBeVisible();
  },
};
