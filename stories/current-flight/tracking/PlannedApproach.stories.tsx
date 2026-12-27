import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { PlannedApproach } from "~/features/flight/components/Dashboard/Tracking/Card/PlannedApproach";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { minutesFromNow, NOW } from "../../fixtures/trackingViews";
import { atWidth, CARD_WIDTHS } from "../../support/frames";

const meta = {
  title: "Current flight/Tracking/Planned approach",
  component: PlannedApproach,
  decorators: [
    (Story) => (
      <TintedCard title="Approach">
        <Story />
      </TintedCard>
    ),
    atWidth(1080),
  ],
  args: {
    topOfDescent: minutesFromNow(48),
    arrival: { star: "PARCH4", from: "ENE" },
    landing: {
      runway: "31L",
      course: "310°",
      announced: { name: "ILS", atisLetter: "Q" },
      ils: { code: "IMOH", frequency: "111.35 MHz" },
    },
    touchdown: { time: minutesFromNow(75), scheduled: minutesFromNow(45), provenance: "estimated" },
    isReading: false,
    now: NOW,
  },
  parameters: {
    docs: {
      description: {
        component: `
What leads the Approach view, in the largest type on it: when the descent starts, the arrival from the flight plan,
the approach at its end and the landing. The flight plan names the arrival and the runway but not the kind of approach, so that comes
from the ATIS when it names one for the runway. Until then only the runway shows, with its ILS as a note.`,
      },
    },
  },
} satisfies Meta<typeof PlannedApproach>;

export default meta;

type Story = StoryObj<typeof meta>;

export const BeforeTheDescent: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("in 48m")).toBeVisible();
    await expect(canvas.getByText("PARCH4")).toBeVisible();
    await expect(canvas.getByText("Estimated landing").parentElement).toHaveTextContent("in 1h 15m · 30m late");
    await expect(canvas.getByText("ILS 31L")).toBeVisible();
    await expect(canvas.getByText(/ATIS Q/)).toHaveTextContent("310° · 111.35 MHz IMOH · ATIS Q");
  },
};

export const InTheDescent: Story = {
  args: { topOfDescent: minutesFromNow(-12) },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("12m ago")).toBeVisible();
  },
};

export const NothingInTheAtis: Story = {
  args: {
    landing: { runway: "31L", course: "310°", announced: null, ils: { code: "IMOH", frequency: "111.35 MHz" } },
  },
  parameters: {
    docs: { description: { story: "Nobody has said how the runway is approached, so the page doesn't either." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Runway")).toBeVisible();
    await expect(canvas.getByText("31L")).toBeVisible();
    await expect(canvas.getByText("310° · ILS 111.35 MHz IMOH")).toBeVisible();
  },
};

export const NoArrivalFiled: Story = {
  args: { arrival: null, landing: null },
  parameters: { docs: { description: { story: "A plan that goes direct to the airport, with no runway chosen." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText("Arrival")).toBeNull();
    await expect(canvas.getByText("No arrival runway assigned yet")).toBeVisible();
  },
};

export const OnAPhone: Story = { decorators: [atWidth(CARD_WIDTHS.phone)] };

export const LongNames: Story = {
  args: {
    arrival: { star: "LENDY8A", from: "LENDY" },
    landing: { runway: "31L", course: "310°", announced: { name: "VISUAL", atisLetter: "Q" }, ils: null },
  },
  decorators: [atWidth(CARD_WIDTHS.phone)],
  play: async ({ canvasElement }) => {
    const landing = within(canvasElement).getByText("VISUAL 31L").getBoundingClientRect();
    await expect(landing.right).toBeLessThan(canvasElement.getBoundingClientRect().left + CARD_WIDTHS.phone);
  },
};
