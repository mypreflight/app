import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, waitFor } from "storybook/test";
import { PilotRotationRouteGlobe } from "~/features/rotation/components/Route/PilotRotationRouteGlobe";
import { routeAirports, routeTracks } from "~/features/rotation/model/calculation/rotationRoute.calculation";
import { timeLegs } from "~/features/rotation/model/calculation/rotationTimeline.calculation";
import { FLOWN_LEGS, ROTATION_AIRPORTS, underwayRotation } from "../fixtures/rotations";

const AIRPORTS_BY_ID = new Map(ROTATION_AIRPORTS.map((airport) => [airport.id, airport]));
const LEGS = timeLegs(underwayRotation, FLOWN_LEGS, null);

const meta = {
  title: "Rotations/Route globe",
  component: PilotRotationRouteGlobe,
  decorators: [
    (Story) => (
      <div className="history-sky relative h-96 w-[40rem] max-w-full overflow-hidden rounded-xl">
        <Story />
      </div>
    ),
  ],
  args: {
    tracks: routeTracks(LEGS, AIRPORTS_BY_ID),
    airports: routeAirports(LEGS, AIRPORTS_BY_ID),
    highlightedLegId: null,
    onHighlight: fn(),
    onOpen: fn(),
  },
  argTypes: {
    tracks: { control: false },
    airports: { control: false },
    highlightedLegId: { control: false },
    onHighlight: { description: "Called with the leg whose line is pointed at, and with null when it is left." },
    onOpen: { description: "Called with the leg whose line is clicked." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The globe inside the Route card, loaded lazily: the grey globe framed to fit every leg, each leg's line in Signal
Indigo with the airports marked. Pointing at a line reports its leg; a lit leg turns 3.5px Signal Indigo while the
others turn grey.`,
      },
    },
  },
} satisfies Meta<typeof PilotRotationRouteGlobe>;

export default meta;
type Story = StoryObj<typeof meta>;

export const NoLegLit: Story = {
  parameters: { docs: { description: { story: "Frankfurt to New York and back, nothing pointed at." } } },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector("canvas")).not.toBeNull(), { timeout: 8000 });
  },
};

export const LegLit: Story = {
  args: { highlightedLegId: "lh405-leg" },
  parameters: {
    docs: { description: { story: "LH405 lit from the timeline or the legs: its line in Signal Indigo, LH404 grey." } },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector("canvas")).not.toBeNull(), { timeout: 8000 });
  },
};
