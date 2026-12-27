import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { TaxiMap } from "~/features/flight/components/Dashboard/Tracking/Ground/TaxiMap";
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

export const ReadingTheAirport: Story = { args: { ground: null } };
