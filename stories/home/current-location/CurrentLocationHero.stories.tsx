import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, waitFor } from "storybook/test";
import { CurrentLocationHero } from "~/features/flight/components/Dashboard/Main/Hero/CurrentLocationHero";
import { CurrentLocationHeroLoader } from "~/features/flight/components/Dashboard/Main/Hero/CurrentLocationHeroLoader";
import { TravelType } from "~/features/travel/model/travel.model";
import { settledAirport } from "../../fixtures/airports";
import {
  departureAirportOfArrival,
  groundStopAfterDeadHead,
  groundStopAfterFlight,
  groundStopAfterTrackedFlight,
  newYorkLayout,
  newYorkLayoutWithoutStand,
  trackedArrivalTrack,
  travelAfterFlight,
} from "../../fixtures/groundStops";
import { withApi } from "../../support/api";
import { CARD_WIDTHS, expectPhonePageFits, onPhonePage } from "../../support/frames";
import { expectParkedLabelOutOfLayout, expectPhonePageFitsThroughIntro, waitForGlobeToRise } from "../../support/globe";

const fetchTrackedArrivalPath = fn((_flightId: string) => Promise.resolve(trackedArrivalTrack));

const meta = {
  title: "Home/Current location/Hero",
  component: CurrentLocationHero,
  decorators: [
    (Story) => (
      <div className="@container" style={{ width: 1136, maxWidth: "100%" }}>
        <Story />
      </div>
    ),
  ],
  args: {
    groundStop: groundStopAfterFlight(),
    layout: newYorkLayout,
    latestTravel: travelAfterFlight(),
    travelFlightNumber: "DLH400",
    onTravelCreated: () => undefined,
  },
  argTypes: {
    groundStop: {
      control: false,
      description: "Where the pilot is on the ground, and the flight that brought them there.",
    },
    layout: { control: false, description: "The airport's stands, terminals and runways, for the stand view." },
    latestTravel: {
      control: false,
      description: "The pilot's latest travel, which can also bring them to the airport.",
    },
    travelFlightNumber: { description: "The flight number of the flight the latest travel took." },
    onTravelCreated: { description: "Called once the pilot logs a new travel from here." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The top of the dashboard while the pilot is on the ground between flights. A live globe rises out of the card and
replays the last arrival along the path flown, or its great circle when no path was recorded (as on a travel), then
rests on the airport; the stand view dives to the aircraft
parked at its stand. Beside it, the airport, the local time, how long the pilot has been on the ground and the flight
that brought them. The sky band follows the time of day at the airport. On narrow cards the globe stacks above the text.
On a phone, under 480px, the globe becomes an orb rising out of the card's corner beside the greeting, and the local
time joins the clock, the stand and the aircraft as a fourth figure, two to a row, with the clock in hours and minutes.
Tapping the orb opens the globe in a sheet with the globe, stand and replay buttons; its credits fold into a © button.
With reduced motion the globe starts at rest. If the map cannot draw, the card keeps everything but the globe.
`,
      },
    },
  },
} satisfies Meta<typeof CurrentLocationHero>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AfterAFlight: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot landed at JFK on DLH400 and stands at their stand. The globe replays the flight from Frankfurt.",
      },
    },
  },
};

export const AfterATrackedFlight: Story = {
  args: { groundStop: groundStopAfterTrackedFlight() },
  decorators: [withApi({ flightService: { fetchFlightPath: fetchTrackedArrivalPath } })],
  parameters: {
    docs: {
      description: {
        story:
          "DLH400 was flown with the Transponder on, across the North Atlantic well north of the great circle. The globe waits for the path flown and replays the arrival along it.",
      },
    },
  },
  play: async ({ args, canvasElement }) => {
    await waitFor(() => expect(fetchTrackedArrivalPath).toHaveBeenCalledWith(args.groundStop.arrivedOn?.id));
    await waitForGlobeToRise(canvasElement);
  },
};

export const AfterADeadHead: Story = {
  args: {
    groundStop: groundStopAfterDeadHead(),
    layout: newYorkLayoutWithoutStand,
    latestTravel: travelAfterFlight(TravelType.DeadHeadManual),
    travelFlightNumber: undefined,
  },
  decorators: [
    withApi({ airportService: { fetchById: () => Promise.resolve(settledAirport(departureAirportOfArrival)) } }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The pilot logged a dead-head to JFK. No aircraft or stand is theirs, so the time on the ground is the only figure, and the globe replays the move from Frankfurt.",
      },
    },
  },
};

export const NoStand: Story = {
  args: { layout: newYorkLayoutWithoutStand },
  parameters: {
    docs: {
      description: {
        story: "The flight closed without an arrival stand. The stand view shows the airport instead.",
      },
    },
  },
};

export const Phone: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "On a phone the globe is an orb in the card's corner that opens the globe sheet, and the clock, local time, stand and aircraft sit two to a row. The orb never shows the stand view, so the aircraft's label stays out of the layout and the page can't scroll sideways.",
      },
    },
  },
  decorators: [onPhonePage(CARD_WIDTHS.phone)],
  play: async ({ canvas, canvasElement }) => {
    const figures = canvas.getByText(/^On the ground since/).closest("dl");

    await waitFor(() => expect(figures).toHaveClass("grid-cols-2"));
    await expect(figures?.children).toHaveLength(4);
    await expect(canvas.getByText(/^Local time · UTC/)).toBeVisible();
    await expect(canvas.getByText("A2B")).toBeVisible();
    await expect(canvas.getByText("Stand · T4")).toBeVisible();
    await expect(canvas.getByRole("timer")).not.toHaveTextContent(/:\d\d:\d\d/);
    await expect(await canvas.findByRole("button", { name: "Open the globe" })).toHaveAttribute(
      "aria-haspopup",
      "dialog",
    );
    await expect(canvas.getByRole("button", { name: "Map credits" })).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Show the globe" })).toBeNull();
    await waitForGlobeToRise(canvasElement);
    await expectParkedLabelOutOfLayout(canvasElement);
    await expectPhonePageFitsThroughIntro(canvasElement);
  },
};

export const Loading: Story = {
  parameters: { docs: { description: { story: "While the dashboard works out whether a flight is in progress." } } },
  render: () => <CurrentLocationHeroLoader />,
};

export const LoadingOnAPhone: Story = {
  decorators: [onPhonePage(CARD_WIDTHS.phone)],
  parameters: {
    docs: {
      description: {
        story:
          "While the dashboard works out whether a flight is in progress, on a phone. The figures wrap, so the page doesn't scroll sideways.",
      },
    },
  },
  render: () => <CurrentLocationHeroLoader />,
  play: async ({ canvasElement }) => {
    await expectPhonePageFits(canvasElement);
  },
};
