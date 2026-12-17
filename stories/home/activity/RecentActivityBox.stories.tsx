import type { Meta, StoryObj } from "@storybook/react-vite";
import { FlightStatus } from "~/features/flight";
import type { FilledSchedule, Flight, Schedule } from "~/features/flight/model/flight.model";
import { RecentActivityBox } from "~/features/stats/components/Dashboard/RecentActivityBox";
import type { StatsSummary } from "~/features/stats/model/stats.model";
import { flightFixture, type RouteFixture } from "../../fixtures/flights";
import { withApi } from "../../support/api";
import { atWidth, CARD_WIDTHS } from "../../support/frames";

const HOUR = 3_600_000;

function movedBack(date: Date | null, by: number): Date | null {
  return date === null ? null : new Date(date.getTime() - by);
}

function shiftedSchedule(schedule: Schedule, by: number): Schedule {
  return {
    offBlockTime: movedBack(schedule.offBlockTime, by),
    takeoffTime: movedBack(schedule.takeoffTime, by),
    arrivalTime: movedBack(schedule.arrivalTime, by),
    onBlockTime: movedBack(schedule.onBlockTime, by),
  };
}

function shiftedPlan(schedule: FilledSchedule, by: number): FilledSchedule {
  return {
    offBlockTime: new Date(schedule.offBlockTime.getTime() - by),
    takeoffTime: new Date(schedule.takeoffTime.getTime() - by),
    arrivalTime: new Date(schedule.arrivalTime.getTime() - by),
    onBlockTime: new Date(schedule.onBlockTime.getTime() - by),
  };
}

function landedHoursAgo(route: RouteFixture, id: string, flightNumber: string, hoursAgo: number): Flight {
  const flight = flightFixture({ route, status: FlightStatus.Closed });
  const by = hoursAgo * HOUR;
  flight.id = id;
  flight.flightNumber = flightNumber;
  flight.timesheet = {
    scheduled: shiftedPlan(flight.timesheet.scheduled, by),
    estimated: flight.timesheet.estimated && shiftedPlan(flight.timesheet.estimated, by),
    actual: flight.timesheet.actual && shiftedSchedule(flight.timesheet.actual, by),
  };
  return flight;
}

function summary(distanceNm: number, blockMinutes: number, flights: number): StatsSummary {
  return {
    totals: {
      distanceNm,
      airborneMinutes: blockMinutes - flights * 24,
      blockMinutes,
      flights,
      cycles: flights,
      fuelBurned: flights * 21_800,
    },
    records: {
      longestFlightDistanceNm: 7_000,
      longestFlightMinutes: 860,
      firstFlightAt: "2025-03-14T08:20:00.000Z",
      lastFlightAt: new Date(Date.now() - 5 * HOUR).toISOString(),
    },
    mostFlownAircraftType: "B77W",
    mostFlownAirline: null,
    geography: { airports: 71, countries: 34, continents: 6, mostVisitedAirport: null },
  };
}

const NOTHING_FLOWN: StatsSummary = {
  totals: { distanceNm: 0, airborneMinutes: 0, blockMinutes: 0, flights: 0, cycles: 0, fuelBurned: 0 },
  records: { longestFlightDistanceNm: 0, longestFlightMinutes: 0, firstFlightAt: null, lastFlightAt: null },
  mostFlownAircraftType: null,
  mostFlownAirline: null,
  geography: { airports: 0, countries: 0, continents: 0, mostVisitedAirport: null },
};

function serving(answer: StatsSummary | null) {
  return withApi({
    statsService: {
      fetchSummary: () => (answer === null ? Promise.reject(new Error("offline")) : Promise.resolve(answer)),
    },
  });
}

const WEEK = [
  landedHoursAgo("polar", "week-polar", "CX845", 5.3),
  landedHoursAgo("longHaul", "week-long-haul", "LH40", 62),
  landedHoursAgo("short", "week-short", "AA4917", 130),
];

const EARLIER_WEEK = WEEK.slice(1);

function currentFlight(status: FlightStatus): Flight {
  const flight = flightFixture({ route: "polar", status });
  flight.id = "week-current";
  flight.flightNumber = "CX845";
  return flight;
}

const meta = {
  title: "Home/Your activity",
  component: RecentActivityBox,
  decorators: [atWidth(1136)],
  args: {
    flights: WEEK,
    currentFlight: null,
    loadingFlights: false,
    failedFlights: false,
  },
  argTypes: {
    flights: {
      control: false,
      description: "The pilot's latest closed flights, newest first; those inside the week are drawn.",
    },
    currentFlight: {
      control: false,
      description: "The flight the pilot is checked in for, drawn in the week at whatever stage it has reached.",
    },
    loadingFlights: { description: "The closed flights or the current flight are still loading." },
    failedFlights: { description: "The closed flights could not be loaded." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The pilot's flying at a glance. Total block time leads, with the days it adds up to and the date of the first flight,
over the flights, fuel burned, airports and countries. Beside it the distance flown travels from the Earth towards
the Moon and back, one round trip of 415,119 nm. Below, the last seven days in UTC: each flight is a bar from off-block
to on-block, the stops between them carry the airport, and a line marks now. The current flight joins the week from
check-in: a dashed bar at its expected times before off-block, solid up to now and dashed to its expected on-block in
the air, and solid once on block, when it also counts towards the week's block time. A bar opens its flight; hovering
or focusing it shows the times. The first time the card scrolls into view the week is drawn from the left and the trip
climbs to its distance; with reduced motion both start finished. Totals come from the stats summary, the week from
the closed flights the dashboard already loads and the current flight.
`,
      },
    },
  },
} satisfies Meta<typeof RecentActivityBox>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ThisWeek: Story = {
  parameters: {
    docs: {
      description: { story: "A pilot who flew three legs this week and is part of the way to the Moon and back." },
    },
  },
  decorators: [serving(summary(287_136, 31_947, 214))],
};

export const CheckedIn: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Checked in for the next flight: it waits as a dashed bar at its expected times, named beside now, and the summary says it is in progress without counting it yet.",
      },
    },
  },
  args: { flights: EARLIER_WEEK, currentFlight: currentFlight(FlightStatus.CheckedIn) },
  decorators: [serving(summary(287_136, 31_947, 214))],
};

export const InTheAir: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "In cruise: the bar is solid from off-block to now and dashed on to the expected on-block, with the block time so far in its tooltip.",
      },
    },
  },
  args: { flights: EARLIER_WEEK, currentFlight: currentFlight(FlightStatus.InCruise) },
  decorators: [serving(summary(287_136, 31_947, 214))],
};

export const InTheAirOnAPhone: Story = {
  parameters: {
    docs: { description: { story: "The flight in the air on a phone, named beside now." } },
  },
  args: { flights: EARLIER_WEEK, currentFlight: currentFlight(FlightStatus.InCruise) },
  decorators: [serving(summary(287_136, 31_947, 214)), atWidth(CARD_WIDTHS.phone)],
};

export const JustArrived: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "On block but not yet closed: the flight is drawn and counted like a closed one, and its bar still opens the flight's tracking page.",
      },
    },
  },
  args: { flights: EARLIER_WEEK, currentFlight: currentFlight(FlightStatus.OnBlock) },
  decorators: [serving(summary(287_136, 31_947, 214))],
};

export const BeyondTheMoon: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A pilot whose distance has gone to the Moon and back more than once, so the trip counts the round trips and how far into the next.",
      },
    },
  },
  decorators: [serving(summary(962_480, 118_220, 701))],
};

export const QuietWeek: Story = {
  parameters: { docs: { description: { story: "A new pilot with no flight in the last seven days." } } },
  args: { flights: [] },
  decorators: [serving(summary(8_310, 1_642, 9))],
};

export const NothingFlownYet: Story = {
  args: { flights: [] },
  decorators: [serving(NOTHING_FLOWN)],
  parameters: {
    docs: {
      description: {
        story:
          "A pilot whose first flight has not closed yet. Every figure reads zero and the trip to the Moon is still ahead.",
      },
    },
  },
};

export const Phone: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The card on a phone: the figures two to a row, the trip below the lead and the week with day numbers only.",
      },
    },
  },
  decorators: [serving(summary(287_136, 31_947, 214)), atWidth(CARD_WIDTHS.phone)],
};

export const LoadFailed: Story = {
  parameters: { docs: { description: { story: "Neither the totals nor the flights could be loaded." } } },
  args: { flights: [], failedFlights: true },
  decorators: [serving(null)],
};
