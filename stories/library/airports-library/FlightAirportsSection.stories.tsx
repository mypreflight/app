import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, waitFor, within } from "storybook/test";
import { FlightAirportsSection } from "~/features/airport/components/Library/FlightAirportsSection";
import { LibraryFlightRole } from "~/features/airport/model/airportLibrary.model";
import { anchorAt } from "~/features/airport/model/calculation/nearestAnchor.calculation";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { atNewYork, overTheAtlantic, runwaysOf, standsOf } from "../../fixtures/airportsLibrary";
import { flightFixture } from "../../fixtures/flights";
import { frankfurt } from "../../fixtures/frankfurt";
import { withApi } from "../../support/api";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Library/Airports library/Flight airports",
  component: FlightAirportsSection,
  decorators: [
    withApi({ runwayService: { fetchAll: runwaysOf }, parkingPositionService: { fetchAllCached: standsOf } }),
    (Story) => (
      <div className="@container">
        <Story />
      </div>
    ),
    atWidth(1100),
  ],
  args: {
    flight: flightFixture({ route: "longHaul", status: FlightStatus.InCruise }),
    role: LibraryFlightRole.Current,
    anchor: overTheAtlantic,
    groundSince: null,
  },
  argTypes: {
    flight: { control: false, description: "The current flight, or between flights the next one." },
    role: { control: "select", options: Object.values(LibraryFlightRole), description: "Which of the two it is." },
    anchor: { control: false, description: "Where the pilot is." },
    groundSince: { control: false, description: "Between flights, since when the pilot has been on the ground." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The airports of the pilot's flight at the top of the library: the current flight, or between flights the next one.
The departure and the destination each get a tinted card with the airport's drawing, its runways, longest runway and
stands, its local time and the block time there; the whole card opens the airport. The alternates and ETOPS airports
follow as smaller cards. Between flights the departure card says how long the pilot has been there when they wait at
it. The cards sit side by side on a wide page and stack on a narrow one.
`,
      },
    },
  },
} satisfies Meta<typeof FlightAirportsSection>;

export default meta;

type Story = StoryObj<typeof meta>;

function airportCard(heading: HTMLElement): HTMLElement {
  const card = heading.closest("section");
  if (!card) throw new Error("The airport card has no section");
  return card;
}

export const InFlight: Story = {
  parameters: { docs: { description: { story: "The current flight, in cruise from Frankfurt to New York." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Your flight" })).toBeVisible();
    await expect(canvas.getByText("FRA → JFK")).toBeVisible();
    const departure = airportCard(canvas.getByRole("heading", { name: "Departure" }));
    const destination = airportCard(canvas.getByRole("heading", { name: "Destination" }));
    await waitFor(() => expect(departure).toHaveTextContent("Stands214"));
    await expect(departure).toHaveTextContent("Runways4");
    await expect(departure).toHaveTextContent("Longest4,000m");
    await expect(destination).toHaveTextContent("Longest4,423m");
    await expect(within(destination).getByRole("link", { name: /Airport details/ })).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/airports-library\//),
    );
    await expect(canvas.getByRole("link", { name: /Destination alternate.*PHL/ })).toBeVisible();
  },
};

export const NextFlight: Story = {
  args: {
    flight: flightFixture({ route: "longHaul", status: FlightStatus.Ready }),
    role: LibraryFlightRole.Next,
    anchor: anchorAt(frankfurt),
    groundSince: new Date(Date.now() - 3 * 60 * 60 * 1000),
  },
  parameters: {
    docs: { description: { story: "Between flights, waiting at the departure of the next flight." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Next flight" })).toBeVisible();
    await expect(canvas.getByText(/You’re here, on the ground since/)).toBeVisible();
    await expect(canvas.getByText(/on‑block/)).toBeVisible();
  },
};

export const NextFlightElsewhere: Story = {
  args: {
    flight: flightFixture({ route: "longHaul", status: FlightStatus.Ready }),
    role: LibraryFlightRole.Next,
    anchor: atNewYork,
    groundSince: new Date(Date.now() - 3 * 60 * 60 * 1000),
  },
  parameters: {
    docs: {
      description: {
        story: "Between flights, with the next flight leaving from another airport: the departure shows its off-block.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText(/You’re here/)).toBeNull();
    await expect(canvas.getByText(/off‑block/)).toBeVisible();
  },
};

export const Narrow: Story = {
  decorators: [atWidth(400)],
  parameters: { docs: { description: { story: "On a phone: the cards stack and the drawing spans the card." } } },
  play: async ({ canvasElement }) => {
    const departure = airportCard(within(canvasElement).getByRole("heading", { name: "Departure" }));
    await expect(departure.querySelector(".airport-diagram")?.getBoundingClientRect().width).toBeGreaterThan(300);
  },
};
