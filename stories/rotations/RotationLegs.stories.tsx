import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { PilotRotationLegs } from "~/features/rotation/components/PilotRotationLegs";
import { timeLegs } from "~/features/rotation/model/calculation/rotationTimeline.calculation";
import {
  canceledRotation,
  FLOWN_LEGS,
  LH405_IN_FLIGHT,
  shuttleRotation,
  underwayRotation,
} from "../fixtures/rotations";
import { atWidth } from "../support/frames";

const meta = {
  title: "Rotations/Legs",
  component: PilotRotationLegs,
  decorators: [atWidth(544)],
  args: {
    legs: timeLegs(underwayRotation, FLOWN_LEGS, null),
    currentFlightId: null,
    highlightedLegId: null,
    onHighlight: fn(),
  },
  argTypes: {
    legs: { control: false },
    currentFlightId: { control: false },
    highlightedLegId: { control: false },
    onHighlight: { description: "Called with the leg pointed at or focused, and with null when it is left." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The legs of one rotation on its page, a tinted card with "1 of 2 flown" in its header row and the legs in a tile. Each
leg gives its flight number (to the flight's history once flown, its tracking page before), route and date, the
airport names, then off-block, on-block and block time, labelled actual, Est. or Sched., with the schedule under any
time that moved. A flown leg says how early or late it came on block; a leg to fly shows its flight plan state. The
ground time at each station sits between the legs.`,
      },
    },
  },
} satisfies Meta<typeof PilotRotationLegs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BetweenLegs: Story = {
  parameters: {
    docs: {
      description: {
        story: "LH404 flown nine minutes late; LH405 home planned for the next evening, its flight plan ready.",
      },
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Legs" })).toBeVisible();
    await expect(canvas.getByText((_, element) => element?.textContent === "1 of 2 flown")).toBeVisible();
    await expect(canvas.getByText("+9 min late")).toBeVisible();
    await expect(canvas.getByText("F-PLN ready")).toBeVisible();
    await expect(canvas.getByText(/On the ground at/)).toBeVisible();
    await expect(canvas.getByText("Sched. off‑block")).toBeVisible();
    await userEvent.hover(canvas.getByRole("link", { name: "LH405" }));
    await expect(args.onHighlight).toHaveBeenLastCalledWith("lh405-leg");
    await userEvent.unhover(canvas.getByRole("link", { name: "LH405" }));
    await expect(args.onHighlight).toHaveBeenLastCalledWith(null);
  },
};

export const InFlight: Story = {
  args: { legs: timeLegs(underwayRotation, FLOWN_LEGS, LH405_IN_FLIGHT), currentFlightId: LH405_IN_FLIGHT.id },
  parameters: {
    docs: {
      description: {
        story:
          "LH405 is the pilot's current flight, off-block twelve minutes late: its on-block is estimated and the leg is marked Current.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Est. on‑block")).toBeVisible();
    await expect(canvas.getByText("Current")).toBeVisible();
  },
};

export const AllFlown: Story = {
  args: { legs: timeLegs(shuttleRotation, FLOWN_LEGS, null) },
  parameters: {
    docs: {
      description: {
        story: "Three shuttle legs, all flown: one early, two late, with the ground time between each.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText((_, element) => element?.textContent === "3 of 3 flown")).toBeVisible();
    await expect(canvas.getAllByText(/On the ground at/)).toHaveLength(2);
    await expect(canvas.getByText("3 min early")).toBeVisible();
  },
};

export const Cancelled: Story = {
  args: { legs: timeLegs(canceledRotation, FLOWN_LEGS, null) },
  parameters: {
    docs: {
      description: {
        story:
          "A rotation cancelled after its first leg: the leg not flown reads Cancelled, struck through, with no ground time before it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Cancelled")).toBeVisible();
    await expect(canvas.queryByText(/On the ground at/)).toBeNull();
    await expect(canvas.queryByText("No F-PLN yet")).toBeNull();
  },
};
