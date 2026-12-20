import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { PilotRotationDetails } from "~/features/rotation/components/PilotRotationDetails";
import { americanAirlines } from "../fixtures/fleet";
import { lufthansa } from "../fixtures/operators";
import {
  BETWEEN_LEGS_NOW,
  canceledRotation,
  FLOWN_LEGS,
  IN_FLIGHT_NOW,
  LH405_IN_FLIGHT,
  ROTATION_AIRPORTS,
  shuttleRotation,
  underwayRotation,
} from "../fixtures/rotations";

const meta = {
  title: "Rotations/Rotation",
  component: PilotRotationDetails,
  args: {
    rotation: underwayRotation,
    airports: ROTATION_AIRPORTS,
    operator: lufthansa,
    flown: FLOWN_LEGS,
    inProgress: null,
    now: BETWEEN_LEGS_NOW,
  },
  argTypes: {
    rotation: { control: false },
    airports: { control: false },
    operator: { control: false },
    flown: { control: false },
    inProgress: { control: false },
    now: { control: false },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: `
\`/rotations/:id\`: one rotation, for the pilot it is assigned to.

- **Header.** A tinted card with the airline's fin, the name and status, the airline and the journey in cities, four
  figures (legs flown, block time against the schedule, first off-block to last on-block, great-circle distance) and
  the duty timeline at full width: each flown leg a solid bar inside the outline of its schedule, legs to fly dashed,
  ground time grey with its length, the days and UTC hours below.
- **Legs.** Each leg with its flight number (to the flight's history once it is flown, its tracking page before),
  route, date and airports, then off-block, on-block and block time, labelled actual, Est. or Sched., with the
  schedule under any time that moved. A flown leg shows how early or late it arrived; a leg to fly shows whether its
  flight plan is ready. The ground time between legs sits between them.
- **Route.** A globe on the flight history's sky tint: the path flown for each recorded leg, a dashed great circle for
  the rest.

Pointing at or focusing a leg in any of the three lights it in the other two: its bar gets a ring, its row a tint, and
its line on the globe turns Signal Indigo while the others turn grey.`,
      },
    },
  },
} satisfies Meta<typeof PilotRotationDetails>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BetweenLegs: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "LH404 flown nine minutes late into New York; LH405 home is planned for the next evening and its flight plan is ready.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 1, name: /FRA-JFK-FRA 2026-12-03/ })).toBeVisible();
    await expect(canvas.getByText("Lufthansa · Round trip from Frankfurt via New York")).toBeVisible();
    await expect(canvas.getByText("+9 min late")).toBeVisible();
    await expect(canvas.getByText("F-PLN ready")).toBeVisible();
    await expect(canvas.getByText("Sched. off‑block")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "LH404" })).toHaveAttribute("href", "/flight-history/lh404-flight");
  },
};

export const LegLitEverywhere: Story = {
  parameters: {
    docs: {
      description: {
        story: "Pointing at LH405 in the legs card rings its bar on the timeline and lights its line on the globe.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const bar = canvas.getByRole("link", { name: /^LH405, JFK to FRA/ });
    await expect(bar).not.toHaveAttribute("data-highlighted");
    await userEvent.hover(canvas.getByRole("link", { name: "LH405" }));
    await waitFor(() => expect(bar).toHaveAttribute("data-highlighted", "true"));
    await userEvent.unhover(canvas.getByRole("link", { name: "LH405" }));
    await waitFor(() => expect(bar).not.toHaveAttribute("data-highlighted"));
  },
};

export const InFlight: Story = {
  args: { inProgress: LH405_IN_FLIGHT, now: IN_FLIGHT_NOW },
  parameters: {
    docs: {
      description: {
        story:
          "LH405 off-block twelve minutes late and over the Atlantic: its bar is solid up to now and dashed to the estimated on-block.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Est. on‑block")).toBeVisible();
    await expect(canvas.getByText("+12 min late")).toBeVisible();
    await expect(canvas.getByText("Current")).toBeVisible();
  },
};

export const Finished: Story = {
  args: { rotation: shuttleRotation, operator: americanAirlines },
  parameters: {
    docs: {
      description: {
        story:
          "A day of three shuttle legs, all flown. Only the first leg has a recorded path; the other two are drawn as great circles.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("3", { selector: "dd" })).toBeVisible();
    await expect(
      canvas.getByText("American Airlines · Round trip from Boston via Philadelphia and New York"),
    ).toBeVisible();
    await expect(canvas.getAllByText(/On the ground at/)).toHaveLength(2);
    await expect(canvas.getByText("3 min early")).toBeVisible();
    await expect(canvas.getByText("+5 min late")).toBeVisible();
  },
};

export const Canceled: Story = {
  args: { rotation: canceledRotation },
  parameters: {
    docs: {
      description: {
        story:
          "Operations cancelled the rotation after the first leg, before the second had a flight: that leg reads as cancelled, and the reason and who cancelled it close the legs.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Cancellation")).toBeVisible();
    await expect(canvas.getByText("The aircraft went into heavy maintenance after the first leg.")).toBeVisible();
    await expect(canvas.getByText("Cancelled")).toBeVisible();
    await expect(canvas.queryByText("No F-PLN yet")).toBeNull();
    await expect(
      [...canvasElement.querySelectorAll<HTMLElement>("[data-sweep-bar]")].map((bar) => bar.dataset.stage),
    ).toEqual(["flown", "cancelled"]);
  },
};
