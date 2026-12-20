import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, waitFor, within } from "storybook/test";
import { PilotRotationRoute } from "~/features/rotation/components/Route/PilotRotationRoute";
import { routeAirports, routeTracks } from "~/features/rotation/model/calculation/rotationRoute.calculation";
import { timeLegs } from "~/features/rotation/model/calculation/rotationTimeline.calculation";
import { FLOWN_LEGS, ROTATION_AIRPORTS, shuttleRotation, underwayRotation } from "../fixtures/rotations";
import { atWidth } from "../support/frames";

const AIRPORTS_BY_ID = new Map(ROTATION_AIRPORTS.map((airport) => [airport.id, airport]));
const UNDERWAY_LEGS = timeLegs(underwayRotation, FLOWN_LEGS, null);
const SHUTTLE_LEGS = timeLegs(shuttleRotation, FLOWN_LEGS, null);

const meta = {
  title: "Rotations/Route",
  component: PilotRotationRoute,
  decorators: [atWidth(640)],
  args: {
    tracks: routeTracks(UNDERWAY_LEGS, AIRPORTS_BY_ID),
    airports: routeAirports(UNDERWAY_LEGS, AIRPORTS_BY_ID),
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
Where a rotation flies, on its page: a tinted card titled Route with a legend in its header row and the globe in a
tile on the flight history's sky tint. Each flown leg with a recorded path draws that path solid; every other leg is a
dashed great circle. The legend names only the kinds of line drawn.`,
      },
    },
  },
} satisfies Meta<typeof PilotRotationRoute>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FlownAndPlanned: Story = {
  parameters: {
    docs: {
      description: {
        story: "LH404's recorded path to New York, and LH405 home as a great circle.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Route" })).toBeVisible();
    await expect(canvas.getByText("Flown")).toBeVisible();
    await expect(canvas.getByText("Great circle")).toBeVisible();
    await waitFor(() => expect(canvasElement.querySelector("canvas")).not.toBeNull(), { timeout: 8000 });
  },
};

export const ShuttleDay: Story = {
  args: {
    tracks: routeTracks(SHUTTLE_LEGS, AIRPORTS_BY_ID),
    airports: routeAirports(SHUTTLE_LEGS, AIRPORTS_BY_ID),
  },
  parameters: {
    docs: {
      description: {
        story: "Three short legs around Boston, Philadelphia and New York; only the first has a recorded path.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Flown")).toBeVisible();
    await expect(canvas.getByText("Great circle")).toBeVisible();
  },
};

export const NoAirports: Story = {
  args: { tracks: [], airports: [] },
  parameters: {
    docs: {
      description: {
        story: "The rotation's airports could not be loaded, so there is nothing to draw.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("The route shows here once the rotation's airports are known.")).toBeVisible();
    await expect(canvas.queryByText("Flown")).toBeNull();
    await expect(canvas.queryByText("Great circle")).toBeNull();
  },
};
