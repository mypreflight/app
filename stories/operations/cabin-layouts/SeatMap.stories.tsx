import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import { SeatMap } from "~/features/cabin-layout/components/SeatMap/SeatMap";
import { natSeatMap, natSeatMapWithoutPositions } from "../../fixtures/briefing";
import { onCard } from "../../support/frames";

const meta = {
  title: "Operations/Cabin layouts/Seat map",
  component: SeatMap,
  decorators: [onCard],
  args: { seatMap: natSeatMap },
  argTypes: { seatMap: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "A cabin layout's seats, on the layout page and an aircraft's Seat layout tab: the cabin drawn seat by seat, its cabins, and every seat in a table. AeroLOPA no longer publishes where the seats of a layout stored since November 2026 are, so such a layout has no drawing, and says so, while its cabins and seats are listed as before. Seeded Lufthansa 747-8.",
      },
    },
  },
} satisfies Meta<typeof SeatMap>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Drawn: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvasElement.querySelectorAll("[data-seat]").length).toBeGreaterThan(0);
    await expect(canvas.queryByText(/can't be drawn/)).not.toBeInTheDocument();
  },
};

export const WithoutSeatPositions: Story = {
  args: { seatMap: natSeatMapWithoutPositions },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [mainDeck] = natSeatMapWithoutPositions.decks;

    await expect(canvas.getByText(/no longer publishes where these seats are/)).toBeVisible();
    await expect(canvasElement.querySelector("[data-seat]")).not.toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: /Show all .* seats of the/ }));
    await expect(canvas.getAllByRole("row").slice(1)).toHaveLength(mainDeck.seatCount);
  },
};

export const DiagramOnlyWithoutSeatPositions: Story = {
  args: { seatMap: natSeatMapWithoutPositions, diagramOnly: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText(/no longer publishes where these seats are/)).toBeVisible();
    await expect(canvas.queryByText(/Available seats/)).not.toBeInTheDocument();
  },
};
