import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { DebriefHeader } from "~/features/debrief/components/DebriefHeader";
import { debriefedFlight } from "../../fixtures/debrief";
import { atWidth, CARD_WIDTHS } from "../../support/frames";

const { departureAirport, destinationAirport } = debriefedFlight();

const flown = {
  offBlockTime: new Date("2026-12-22T20:37:39Z"),
  takeoffTime: new Date("2026-12-22T21:04:53Z"),
  arrivalTime: new Date("2026-12-23T05:03:30Z"),
  onBlockTime: new Date("2026-12-23T05:11:08Z"),
};

const meta = {
  title: "Current flight/Debrief/Header",
  component: DebriefHeader,
  decorators: [atWidth(1200)],
  args: { departure: departureAirport, arrival: destinationAirport, flown },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The flight on a sky band, above the takeoff and the landing. The sky is the time of day at the departure airport when the flight took off. A figure shows once its times are known.",
      },
    },
  },
} satisfies Meta<typeof DebriefHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AtNight: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const header = canvas.getByRole("region", {
      name: `${departureAirport.city.name} to ${destinationAirport.city.name}`,
    });
    await expect(header).toHaveAttribute("data-sky", "night");
    await expect(canvas.getByText("Tuesday 22 December, took off at night")).toBeVisible();
    await expect(canvas.getAllByRole("definition").map(({ textContent }) => textContent)).toEqual([
      "21:04z",
      "05:03z",
      "7h 59m",
      "8h 33m",
    ]);
  },
};

export const InDaylight: Story = {
  args: { flown: { ...flown, takeoffTime: new Date("2026-12-22T11:04:53Z") } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Tuesday 22 December, took off in daylight")).toBeVisible();
  },
};

export const StillInTheAir: Story = {
  args: { flown: { ...flown, arrivalTime: null, onBlockTime: null } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Takeoff")).toBeVisible();
    await expect(canvas.getAllByRole("definition")).toHaveLength(1);
  },
};

export const LongCityNames: Story = {
  decorators: [atWidth(700)],
  args: {
    departure: { ...departureAirport, city: { id: "a", name: "Petropavlovsk-Kamchatsky" } },
    arrival: { city: { id: "b", name: "San Fernando del Valle de Catamarca" } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const header = canvas.getByRole("region");
    await expect(canvas.getByText("Block time")).toBeVisible();
    await expect(header.scrollWidth).toBeLessThanOrEqual(header.clientWidth);
  },
};

export const OnAPhone: Story = {
  decorators: [atWidth(CARD_WIDTHS.phone)],
  play: async ({ canvasElement }) => {
    const header = within(canvasElement).getByRole("region");
    await expect(header.scrollWidth).toBeLessThanOrEqual(header.clientWidth);
  },
};
