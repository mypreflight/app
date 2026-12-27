import type { Meta, StoryObj } from "@storybook/react-vite";
import { type ComponentProps, useEffect, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { AdsbProvider, useAdsbData } from "~/features/adsb/hooks/useAdsbData";
import { FlightStatus } from "~/features/flight";
import { EnRouteView } from "~/features/flight/components/Dashboard/Tracking/View/EnRouteView";
import { TaxiInView } from "~/features/flight/components/Dashboard/Tracking/View/TaxiInView";
import { TaxiOutView } from "~/features/flight/components/Dashboard/Tracking/View/TaxiOutView";
import { routeMilestones } from "~/features/flight/model/calculation/routeMilestones.calculation";
import { RouteBriefingContext, usePlannedRoute } from "~/features/route/hooks/useRouteBriefing";
import { UserRole } from "~/features/user/model/user.model";
import { nearestToMidAtlantic } from "../../fixtures/airportsLibrary";
import { natApi, natBriefing, natFlight, takeoffOf } from "../../fixtures/briefing";
import { syntheticTrack } from "../../fixtures/flights";
import { BEFORE_THE_ENTRY, etopsAirports, oceanicEntry } from "../../fixtures/trackingViews";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { onNatFlight } from "../../support/briefing";

const inCruise = natFlight(FlightStatus.InCruise);

function EnRouteInTheAir(props: ComponentProps<typeof EnRouteView>) {
  const { setFlightId } = useAdsbData();

  useEffect(() => setFlightId(props.flight.id), [setFlightId, props.flight.id]);

  return <EnRouteView {...props} />;
}

/** The route of these stories keeps no selection of its own, and a waypoint's card shows the selected one. */
function EnRouteWithSelection(props: ComponentProps<typeof EnRouteView>) {
  const route = usePlannedRoute();
  const [selectedOrdinal, select] = useState<number | null>(null);

  return (
    <RouteBriefingContext.Provider value={route && { ...route, selectedOrdinal, select }}>
      <EnRouteInTheAir {...props} />
    </RouteBriefingContext.Provider>
  );
}

const meta = {
  title: "Current flight/Tracking/Views with a map",
  component: EnRouteView,
  render: (args) => <EnRouteInTheAir {...args} />,
  decorators: [
    (Story) => (
      <AdsbProvider>
        <div className="h-[44rem]">
          <Story />
        </div>
      </AdsbProvider>
    ),
    onNatFlight,
    withApi({
      ...natApi,
      airportService: {
        ...natApi.airportService,
        fetchNearest: async () => nearestToMidAtlantic,
        fetchNotams: async () => [],
      },
      parkingPositionService: { ...natApi.parkingPositionService, fetchAll: async () => [] },
      gateService: { fetchAll: async () => [] },
    }),
    signedInAs(UserRole.CabinCrew),
  ],
  args: {
    flight: inCruise,
    now: BEFORE_THE_ENTRY,
    isCurrent: true,
    notices: null,
    isOceanic: false,
    milestones: routeMilestones(natBriefing.route.fixes, natBriefing.oceanicCrossing, takeoffOf(inCruise)),
    entry: oceanicEntry(),
    onSetEntry: fn(),
    lift: null,
    isEntering: false,
  },
  parameters: {
    adsbTrack: syntheticTrack(inCruise, 0.12),
    docs: {
      story: { inline: false, iframeHeight: 760 },
      description: {
        component:
          "Four of the flight's views have a map with their cards beside it. In cruise and Oceanic share one map, which moves from the flight so far to the crossing. Taxi out and Taxi in lay the aircraft over MyPreflight Map.",
      },
    },
  },
} satisfies Meta<typeof EnRouteView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InCruise: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("complementary", { name: "Cruise briefing" })).toBeVisible();
    await expect(await canvas.findByRole("button", { name: "Filters" })).toBeVisible();
    await expect(canvas.queryByRole("region", { name: "ETOPS airports" })).toBeNull();
    await expect(canvas.getByText("Top of descent")).toBeVisible();
    // The top bar has it on every view, so the card doesn't repeat it.
    await expect(canvas.queryByText(/^Oceanic entry/)).toBeNull();
    await expect(await canvas.findByRole("heading", { name: "Nearest airports" })).toBeVisible();
  },
};

/** The airports at both ends open like every other point on the map. */
export const AirportOnTheRoute: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const { icaoCode, name } = inCruise.departureAirport;
    const dots = await canvas.findAllByText(icaoCode, { selector: ".map-airport-dot-name" }, { timeout: 10_000 });
    // The flat map repeats the world on both sides, and only one of the copies is in view.
    const inView = dots.find((dot) => {
      const { left, right } = dot.getBoundingClientRect();
      return left >= 0 && right <= window.innerWidth;
    });
    await userEvent.click(inView ?? dots[0]);
    await waitFor(() => expect(canvas.getByRole("region", { name })).toBeVisible());
    await userEvent.click(canvas.getByRole("button", { name: "Close the airport" }));
    await waitFor(() => expect(canvas.queryByRole("region", { name })).toBeNull());
  },
};

export const AirportOnTheFlatRoute: Story = {
  beforeEach: () => {
    window.localStorage.setItem("map-projection.tracking", JSON.stringify("mercator"));

    return () => window.localStorage.removeItem("map-projection.tracking");
  },
  play: AirportOnTheRoute.play,
};

export const Oceanic: Story = {
  args: { isOceanic: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const airports = within(await canvas.findByRole("region", { name: "ETOPS airports" }));
    const [airport] = etopsAirports;
    await userEvent.click(airports.getByRole("button", { name: airport.icaoCode }));
    await waitFor(() => expect(canvas.getByRole("region", { name: airport.name })).toBeVisible());
    await userEvent.click(canvas.getByRole("button", { name: "Close the airport" }));
    await waitFor(() => expect(canvas.queryByRole("region", { name: airport.name })).toBeNull());
  },
};

/** A waypoint opens where an airport does, under the search, and the two never stand together. */
export const WaypointOnTheCrossing: Story = {
  render: (args) => <EnRouteWithSelection {...args} />,
  args: { isOceanic: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [airport] = etopsAirports;
    await canvas.findByRole("region", { name: "ETOPS airports" });
    const { fix } = oceanicEntry();
    const search = canvas.getByRole("textbox", { name: "Find an airport, waypoint or track" });
    await userEvent.type(search, fix);
    await userEvent.click(await canvas.findByRole("button", { name: `Show ${fix} on the map` }));
    const card = await canvas.findByRole("region", { name: `Fix ${fix}` });
    await waitFor(() =>
      expect(card.getBoundingClientRect().left).toBe(
        canvasElement.querySelector("search")?.getBoundingClientRect().left,
      ),
    );
    const airports = within(await canvas.findByRole("region", { name: "ETOPS airports" }));
    await userEvent.click(airports.getByRole("button", { name: airport.icaoCode }));
    await waitFor(() => expect(canvas.getByRole("region", { name: airport.name })).toBeVisible());
    await expect(canvas.queryByRole("region", { name: `Fix ${fix}` })).toBeNull();
  },
};

export const TaxiOut: Story = {
  args: { status: FlightStatus.TaxiingOut } as never,
  render: ({ now }) => (
    <TaxiOutView flight={natFlight(FlightStatus.TaxiingOut)} now={now} isCurrent={true} notices={null} />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Taxi out" })).toBeVisible();
    await expect(await canvas.findByRole("button", { name: "Switch the departure runway" })).toBeVisible();
    await expect(canvas.getByRole("heading", { name: /^NOTAMs at/ })).toBeInTheDocument();
  },
};

export const TaxiIn: Story = {
  args: { status: FlightStatus.TaxiingIn } as never,
  render: ({ now }) => (
    <TaxiInView flight={natFlight(FlightStatus.TaxiingIn)} now={now} isCurrent={true} notices={null} />
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Taxi in" })).toBeVisible();
    await expect(await canvas.findByRole("button", { name: /the arrival stand$/ })).toBeVisible();
  },
};

export const ParkedAtTheStand: Story = {
  args: { status: FlightStatus.OnBlock } as never,
  render: ({ now }) => (
    <TaxiInView flight={natFlight(FlightStatus.OnBlock)} now={now} isCurrent={true} notices={null} />
  ),
  parameters: {
    docs: {
      description: { story: "Taxi in stays until the flight is closed, so deboarding and closing happen here." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("On-block")).toBeVisible();
    await expect(canvas.getByText(/^Ready to begin/)).toBeVisible();
  },
};
