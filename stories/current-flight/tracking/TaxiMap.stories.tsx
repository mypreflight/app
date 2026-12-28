import type { Meta, StoryObj } from "@storybook/react-vite";
import { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { TaxiMap } from "~/features/flight/components/Dashboard/Tracking/Ground/TaxiMap";
import { createLift, ViewLeaving } from "~/features/flight/components/Dashboard/Tracking/View/viewLeaving";
import { UserRole } from "~/features/user/model/user.model";
import { natFlight } from "../../fixtures/briefing";
import { notamClosures } from "../../fixtures/closures";
import { aircraftAt } from "../../fixtures/trackingViews";
import { warsawAirport, warsawGround, warsawMap, warsawRecords } from "../../fixtures/warsawAirportMap";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";

const longestTaxiway = [...warsawGround.taxiways].sort((a, b) => b.path.length - a.path.length)[0];
const taxied = longestTaxiway.path.map(([longitude, latitude]) =>
  aircraftAt(latitude, longitude, { altitude: 0, groundSpeed: 14, isOnGround: true, track: undefined }),
);

const departing = { ...natFlight(FlightStatus.TaxiingOut), departureAirport: warsawAirport };

const meta = {
  title: "Current flight/Tracking/Taxi map",
  component: TaxiMap,
  decorators: [
    (Story) => (
      <div className="relative h-[34rem] overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800">
        <Story />
      </div>
    ),
    withApi({ airportService: { fetchWeather: async () => [], fetchClosures: async () => notamClosures(null) } }),
    signedInAs(UserRole.CabinCrew),
  ],
  args: {
    airport: warsawAirport,
    ground: { records: warsawRecords, map: warsawMap },
    flight: departing as never,
    end: "departure",
    path: taxied,
  },
  parameters: {
    docs: {
      story: { inline: false, iframeHeight: 600 },
      description: {
        component:
          "MyPreflight Map on Taxi out and Taxi in: the airport with the pilot's aircraft and the way it has taxied, wider than the painted centre line and drawn over runways too. The map follows the aircraft until it is moved by hand; what it follows and shows is under Filters.",
      },
    },
  },
} satisfies Meta<typeof TaxiMap>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FollowingTheAircraft: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvasElement.querySelector(".own-aircraft")).not.toBeNull());
    const trail = await waitFor(() => {
      const drawn = canvasElement.querySelector(".own-aircraft-trail");
      expect(drawn?.getAttribute("d")?.length).toBeGreaterThan(10);
      return drawn as SVGPathElement;
    });
    await expect(Number(trail.getAttribute("stroke-width"))).toBeGreaterThanOrEqual(5);
    await expect(canvas.getByRole("button", { name: "Zoom in" })).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Filters" }));
    const page = within(canvasElement.ownerDocument.body);
    const filters = within(await page.findByRole("dialog", { name: "Filters" }));
    await expect(filters.getByRole("button", { name: "Follow: My aircraft" })).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(filters.getByRole("button", { name: "Follow: Whole airport" }));
    await expect(filters.getByRole("button", { name: "Follow: Whole airport" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  },
};

async function turnTheMap(canvasElement: HTMLElement): Promise<HTMLElement> {
  await waitFor(() => expect(canvasElement.querySelector(".own-aircraft")).not.toBeNull());
  const map = canvasElement.querySelector<HTMLElement>(".leaflet-container") as HTMLElement;
  const view = canvasElement.ownerDocument.defaultView as Window;
  map.dispatchEvent(new MouseEvent("mousedown", { bubbles: true, ctrlKey: true, clientX: 200 }));
  view.dispatchEvent(new MouseEvent("mousemove", { clientX: 280 }));
  view.dispatchEvent(new MouseEvent("mouseup"));
  await expect(map.style.transform).toBe("rotate(40deg)");

  return map;
}

export const Turned: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The aircraft turns with the ground, so its nose stays on the taxiway, and the map goes on following it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await turnTheMap(canvasElement);
    const aircraft = canvasElement.querySelector(".own-aircraft");
    await expect(aircraft).not.toHaveClass("map-label-upright");
    await expect(aircraft).not.toHaveClass("map-label-along");
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Filters" }));
    const page = within(canvasElement.ownerDocument.body);
    const filters = within(await page.findByRole("dialog", { name: "Filters" }));
    await expect(filters.getByRole("button", { name: "Follow: My aircraft" })).toHaveAttribute("aria-pressed", "true");
  },
};

const release = fn();
const lift = { ...createLift(taxied[taxied.length - 1]), release };

export const TakeoffWhileTurned: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The route's map has north up, so at takeoff a turned map turns north up first and only then draws back.",
      },
    },
  },
  render: function Render(args) {
    const [isLeaving, setIsLeaving] = useState(false);

    return (
      <ViewLeaving.Provider value={isLeaving ? lift : null}>
        <TaxiMap {...args} />
        <button type="button" className="absolute start-3 bottom-3 z-10" onClick={() => setIsLeaving(true)}>
          Take off
        </button>
      </ViewLeaving.Provider>
    );
  },
  play: async ({ canvasElement }) => {
    release.mockClear();
    const map = await turnTheMap(canvasElement);
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Take off" }));
    await waitFor(() => expect(release).toHaveBeenCalled(), { timeout: 5000 });
    await expect(map.style.transform).toBe("");
  },
};

export const ReadingTheAirport: Story = { args: { ground: null } };
