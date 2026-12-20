import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { PilotActiveRotationCard } from "~/features/rotation/components/PilotActiveRotationCard";
import { timeLegs } from "~/features/rotation/model/calculation/rotationTimeline.calculation";
import { lufthansa } from "../fixtures/operators";
import { BETWEEN_LEGS_NOW, FLOWN_LEGS, IN_FLIGHT_NOW, LH405_IN_FLIGHT, underwayRotation } from "../fixtures/rotations";

const meta = {
  title: "Rotations/Active rotation",
  component: PilotActiveRotationCard,
  args: {
    rotation: underwayRotation,
    legs: timeLegs(underwayRotation, FLOWN_LEGS, null),
    operator: lufthansa,
    now: BETWEEN_LEGS_NOW,
    currentFlightId: null,
    sweep: false,
  },
  argTypes: {
    rotation: { control: false },
    legs: { control: false },
    operator: { control: false },
    now: { control: false },
    currentFlightId: { control: false },
    sweep: { description: "Draw the timeline in from the left the first time it is seen." },
  },
  parameters: {
    docs: {
      description: {
        component: `
A rotation under way, leading the Rotations page: the airline's fin, the name and status, the airline, legs and
dates, Open with the next leg's flight number, the duty timeline across its days, and four figures (legs flown, block
time, first off-block to last on-block, and the next block event with its route and countdown). The footer holds the
next leg's flight plan state, unless it is the current flight, and Rotation details.`,
      },
    },
  },
} satisfies Meta<typeof PilotActiveRotationCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BetweenLegs: Story = {
  parameters: {
    docs: {
      description: {
        story: "On the ground in New York after LH404, with LH405 home planned for the next evening.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: /FRA-JFK-FRA 2026-12-03/ })).toBeVisible();
    await expect(canvas.getByRole("link", { name: /Open LH405/ })).toHaveAttribute("href", "/track/lh405-flight");
    await expect(canvas.getByText(/^Sched\. off‑block LH405 ·/)).toHaveTextContent(
      "Sched. off‑block LH405 · JFK → FRA",
    );
    await expect(canvas.getByText("04DEC · in 21h 10m")).toBeVisible();
    await expect(canvas.getByText("F-PLN ready")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Rotation details" })).toHaveAttribute(
      "href",
      `/rotations/${underwayRotation.id}`,
    );
  },
};

export const InFlight: Story = {
  args: {
    legs: timeLegs(underwayRotation, FLOWN_LEGS, LH405_IN_FLIGHT),
    now: IN_FLIGHT_NOW,
    currentFlightId: LH405_IN_FLIGHT.id,
  },
  parameters: {
    docs: {
      description: {
        story:
          "LH405 is the pilot's current flight, off-block and over the Atlantic: the next block event is its estimated on-block, and the footer leaves out the flight plan state.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/^Est\. on‑block LH405 ·/)).toHaveTextContent("Est. on‑block LH405 · JFK → FRA");
    await expect(canvas.queryByText("F-PLN ready")).toBeNull();
    await expect(canvas.getByRole("link", { name: /Open LH405/ })).toBeVisible();
  },
};
