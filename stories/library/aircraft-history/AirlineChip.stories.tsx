import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { AirlineChip } from "~/features/operator/components/AirlineChip";
import { americanAirlines } from "../../fixtures/fleet";

const meta = {
  title: "Library/Aircraft history/Airline chip",
  component: AirlineChip,
  args: { pressed: false, title: "American Airlines", operator: americanAirlines, onClick: fn() },
  argTypes: {
    pressed: { description: "Whether the list is filtered to this airline." },
    title: { description: "The airline's name, shown on hover." },
    operator: { description: "The airline, or nothing for the chip that shows every airline." },
    onClick: { description: "Called when the chip is pressed." },
  },
  parameters: {
    docs: {
      description: {
        component: `
A chip that filters a list to one airline, with its fin and IATA code, or to every airline. Aircraft history and
Flight history both use it. An airline the app has no fin for shows its code alone, even with a logo.
`,
      },
    },
  },
} satisfies Meta<typeof AirlineChip>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Airline: Story = {
  parameters: { docs: { description: { story: "An airline not chosen." } } },
  play: async ({ canvasElement, args }) => {
    const chip = within(canvasElement).getByRole("button", { name: "AA", pressed: false });
    await expect(chip.querySelector("img")).not.toBeNull();
    await userEvent.click(chip);
    await expect(args.onClick).toHaveBeenCalledOnce();
  },
};

export const Chosen: Story = {
  args: { pressed: true },
  parameters: { docs: { description: { story: "The airline the list is filtered to." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "AA", pressed: true })).toBeVisible();
  },
};

export const EveryAirline: Story = {
  args: { operator: null, title: "All airlines", pressed: true },
  parameters: { docs: { description: { story: "The chip that shows every airline, chosen when nothing is." } } },
  play: async ({ canvasElement }) => {
    const chip = within(canvasElement).getByRole("button", { name: "All", pressed: true });
    await expect(chip.querySelector("img")).toBeNull();
  },
};

export const WithoutAFin: Story = {
  args: {
    title: "Cargolux",
    operator: { icaoCode: "CLX", iataCode: "CV", shortName: "Cargolux", logoUrl: "https://example.com/cargolux.png" },
  },
  parameters: {
    docs: { description: { story: "An airline the app has no fin for: its code alone, even when it has a logo." } },
  },
  play: async ({ canvasElement }) => {
    const chip = within(canvasElement).getByRole("button", { name: "CV" });
    await expect(chip.querySelector("img")).toBeNull();
    await expect(chip).toHaveTextContent(/^CV$/);
  },
};
