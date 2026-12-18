import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, waitFor } from "storybook/test";
import { FlightServiceType, FlightStatus } from "~/features/flight";
import { CurrentFlightHero } from "~/features/flight/components/Dashboard/Main/Hero/CurrentFlightHero";
import { CurrentFlightHeroLoader } from "~/features/flight/components/Dashboard/Main/Hero/CurrentFlightHeroLoader";
import { type FlightFixtureOptions, flightFixture, recordedTrack, syntheticTrack } from "../../fixtures/flights";
import { frankfurtStand } from "../../fixtures/frankfurt";
import { withApi } from "../../support/api";
import { CARD_WIDTHS, expectPhonePageFits, onPhonePage } from "../../support/frames";
import { expectParkedLabelOutOfLayout, expectPhonePageFitsThroughIntro, waitForGlobeToRise } from "../../support/globe";

function inContainer(width: number): Decorator {
  return (Story) => (
    <div className="@container" style={{ width, maxWidth: "100%" }}>
      <Story />
    </div>
  );
}

const meta = {
  title: "Home/Current flight/Hero",
  render: (args) => <CurrentFlightHero flight={flightFixture(args)} />,
  decorators: [
    inContainer(1136),
    withApi({
      flightService: { fetchEventsByFlightId: () => Promise.resolve([]) },
      parkingPositionService: { fetchById: () => Promise.resolve(frankfurtStand) },
    }),
  ],
  args: {
    route: "short",
    status: FlightStatus.InCruise,
    serviceType: FlightServiceType.Passenger,
    delayMinutes: 0,
    blockDeltaMinutes: 0,
  },
  argTypes: {
    route: {
      description: "Seeded route the fixture starts from.",
      control: "inline-radio",
      options: ["short", "longHaul"],
    },
    status: {
      description: "Flight status. The timesheet is laid out so that now falls inside this phase.",
      control: "select",
      options: Object.values(FlightStatus),
    },
    serviceType: {
      description: "Passenger or cargo. Cargo flights load and unload instead of boarding and offboarding.",
      control: "inline-radio",
      options: Object.values(FlightServiceType),
    },
    delayMinutes: {
      description: "Shifts every estimated and actual time later than scheduled.",
      control: { type: "number", step: 5 },
    },
    blockDeltaMinutes: {
      description: "Shortens (negative) or lengthens the estimated block time against the schedule.",
      control: { type: "number", step: 1 },
    },
  },
  parameters: {
    docs: {
      description: {
        component: `
The top of the dashboard while a flight is current, from release until it closes. A live globe rises out of the card
with the whole route on it: the flown track solid, the rest of the way dashed, and the aircraft at its latest ADS-B
position, heading along its track. Opening the page draws the track from departure up to the aircraft. On the ground
no aircraft is drawn on the globe: before off-block the route is dashed, after on-block it is solid, and the stand view
shows the parked aircraft.

**Anatomy**

1. **Header.** Current flight, then the operator's fin, the flight number and the registration.
2. **Route.** The airport codes at 72px, the cities, and the airport names.
3. **Figures.** The reference time with its delay, the distance, and the block time against schedule.
4. **Phase.** The phase with the countdown to the next block event, and the lifecycle track with each stage named.
5. **Footer.** The next step in words, and Manage, the dashboard's one primary action.

**Rules**

- The reference time is off-block until off-block, then on-block. It reads Est. or Sched. unless actual, and carries the
  date when it isn't today in UTC.
- The distance is the great circle until a live position arrives, then flown and to go, and flown once on block.
- The globe frames the whole route. On the ground it offers the stand view: the departure stand before off-block, the
  arrival stand after on-block, or the airport when no stand is assigned. In the air it offers only the globe.
- The sky band follows the time of day at the departure airport before off-block, and at the destination after.
- The card polls ADS-B every 5 s only while the aircraft is taxiing or airborne.
- Layout follows the card's width: under 880px the globe stacks above the text. Under 480px, a phone, the globe shrinks
  to an orb rising out of the card's corner beside the greeting, still opening the tracking map; its view buttons go,
  since the tracking map covers the flight, and its credits fold into a © button. The codes drop to 48px, the
  registration moves beside the flight number, and the three figures share one row in a smaller size, falling back to
  two a row below a 350px column. The delay badge moves under its caption, so the values keep one line.
- The lifecycle track names every stage from 28rem; below that, one line names the current stage and the next one with
  its time.
`,
      },
    },
  },
} satisfies Meta<FlightFixtureOptions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const CheckedIn: Story = {
  args: { status: FlightStatus.CheckedIn },
  parameters: {
    docs: {
      description: {
        story:
          "The crew checked in. Before off-block the whole route is dashed and no aircraft is drawn on the globe; the distance is the great circle. No stand is assigned, so the stand view shows the airport.",
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("heading", { name: "Current flight" })).toBeVisible();
    await expect(canvas.getByText("AA4912")).toBeVisible();
    await expect(canvas.getByText("Boston to Philadelphia")).toBeVisible();
    await expect(await canvas.findByRole("link", { name: "Open the tracking map for AA4912" })).toHaveAttribute(
      "href",
      expect.stringMatching(/^\/track\/.+\/tracking$/),
    );
    await expect(canvas.getByText("Crew checked in")).toBeVisible();
    await expect(canvas.getByText("Great circle")).toBeVisible();
    await expect(canvas.getByText("Start boarding")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Manage" })).toBeVisible();
  },
};

export const BoardingDelayed: Story = {
  args: { status: FlightStatus.BoardingStarted, delayMinutes: 25 },
  parameters: {
    docs: {
      description: {
        story: "Boarding runs 25 minutes late. The estimated off-block carries the delay badge.",
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("+25 min late")).toBeVisible();
    await expect(canvas.getByText(/^Est\. off.block$/)).toBeVisible();
    await expect(canvas.getByText(/^Time to off.block/)).toBeVisible();
  },
};

export const InCruise: Story = {
  args: { status: FlightStatus.InCruise, blockDeltaMinutes: -16 },
  parameters: {
    adsbTrack: recordedTrack,
    docs: {
      description: {
        story:
          "Airborne with a live position. The globe draws the recorded track to the aircraft and dashes the rest of the way. The distance splits into flown and to go, and the estimated block time is shorter than scheduled, so both show. In the air there is no stand view.",
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText(/^Flown · .* nm to go$/)).toBeVisible();
    await expect(canvas.getByText(/^Est\. block · sched /)).toBeVisible();
    await expect(canvas.getByText("Report arrival")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: /^Show (stand|PHL|BOS)/ })).toBeNull();
  },
};

export const AwaitingPosition: Story = {
  args: { status: FlightStatus.InCruise },
  parameters: {
    docs: {
      description: {
        story:
          "Airborne, but no ADS-B position has arrived. The card doesn't guess a position: no aircraft on the globe, and the great-circle distance instead of flown and to go.",
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Great circle")).toBeVisible();
    await expect(canvas.queryByText(/nm to go/)).toBeNull();
  },
};

export const LongHaulInCruise: Story = {
  args: { route: "longHaul", status: FlightStatus.InCruise, serviceType: FlightServiceType.Cargo },
  parameters: {
    adsbTrack: syntheticTrack(flightFixture({ route: "longHaul" }), 0.45),
    docs: {
      description: {
        story:
          "A transatlantic cargo flight just under halfway. The globe frames the whole great circle, and the sky follows the time at New York.",
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Frankfurt to New York")).toBeVisible();
    await expect(await canvas.findByText(/nm to go$/)).toBeVisible();
  },
};

export const CargoAtTheStand: Story = {
  args: { route: "longHaul", status: FlightStatus.CheckedIn, serviceType: FlightServiceType.Cargo },
  parameters: {
    docs: {
      description: {
        story:
          "Checked in for a cargo flight from stand B42 in Frankfurt. The stand view dives to the aircraft at its stand.",
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Start loading")).toBeVisible();
    await expect(await canvas.findByRole("button", { name: "Show stand B42" })).toBeVisible();
  },
};

export const CargoUnloaded: Story = {
  args: { route: "longHaul", status: FlightStatus.OffboardingFinished, serviceType: FlightServiceType.Cargo },
  parameters: {
    docs: {
      description: {
        story:
          "Landed and unloaded; the next step is to close the flight. The whole route is solid, the distance reads flown, and the block time is actual.",
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Flown")).toBeVisible();
    await expect(canvas.getByText("Close flight")).toBeVisible();
    await expect(canvas.getByText(/^Block/)).toBeVisible();
  },
};

export const Phone: Story = {
  args: { status: FlightStatus.InCruise, delayMinutes: 25 },
  decorators: [onPhonePage(CARD_WIDTHS.phone)],
  parameters: {
    adsbTrack: recordedTrack,
    docs: {
      description: {
        story:
          "On a phone the globe is an orb rising out of the card's corner, and tapping it still opens the tracking map. The registration sits beside the flight number, the three figures share one row with the delay under its caption, and one line under the track names the current and next stage. The orb never shows the stand view, so the aircraft's label stays out of the layout and the page can't scroll sideways.",
      },
    },
  },
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("Boston to Philadelphia")).toBeVisible();
    await expect(canvas.getByText("+25 min late")).toBeVisible();
    await expect(canvas.getByText("Next: Taxi in")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Manage" })).toBeVisible();
    await expect(await canvas.findByRole("link", { name: "Open the tracking map for AA4912" })).toBeInTheDocument();
    await expect(canvas.getByText("AA4912").closest("p")).toHaveTextContent("N724AN");
    await expect(canvas.getByRole("button", { name: "Map credits" })).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Show the globe" })).toBeNull();
    await waitFor(() => expect(canvas.getByText(/^Flown/).closest("dl")).toHaveClass("grid-cols-3"));
    await waitForGlobeToRise(canvasElement);
    await expectParkedLabelOutOfLayout(canvasElement);
    await expectPhonePageFitsThroughIntro(canvasElement);
  },
};

export const NarrowPhone: Story = {
  args: { route: "longHaul", status: FlightStatus.OffboardingFinished, serviceType: FlightServiceType.Cargo },
  decorators: [inContainer(296)],
  parameters: {
    docs: {
      description: {
        story:
          "On a 320px phone the codes shrink, the figures fall back to two a row and the next step wraps above Manage. Unloading is the last stage, so the line under the track names it alone.",
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(/^Flown/).closest("dl")).toHaveClass("grid-cols-2");
    await expect(canvas.queryByText(/^Next: /)).toBeNull();
    await expect(canvas.getByText("Close flight")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Manage" })).toBeVisible();
  },
};

export const Loading: Story = {
  parameters: { docs: { description: { story: "While the dashboard loads the current flight." } } },
  render: () => <CurrentFlightHeroLoader />,
};

export const LoadingOnAPhone: Story = {
  decorators: [onPhonePage(CARD_WIDTHS.phone)],
  parameters: {
    docs: {
      description: {
        story:
          "While the dashboard loads the current flight on a phone. The figures wrap, so the page doesn't scroll sideways.",
      },
    },
  },
  render: () => <CurrentFlightHeroLoader />,
  play: async ({ canvasElement }) => {
    await expectPhonePageFits(canvasElement);
  },
};
