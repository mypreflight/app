import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { BriefingFuelCard, FlightFuelCard } from "~/features/flight/components/Fuel/FuelCard";
import {
  type AirportOnFlight,
  AirportOnFlightType,
  type FlightLoadsheet,
  FlightStatus,
  type FuelBreakdown,
} from "~/features/flight/model/flight.model";
import { RouteBriefingContext } from "~/features/route/hooks/useRouteBriefing";
import { natFlight, natLoadsheets, natRouteState, takeoffOf } from "../../../fixtures/briefing";
import { flightFixture } from "../../../fixtures/flights";
import { routeBriefingState, shortHaulBriefing } from "../../../fixtures/routes";
import { atWidth } from "../../../support/frames";

const MINUTE = 60_000;

const nat = natFlight(FlightStatus.BoardingFinished);

function alternate(icaoCode: string): AirportOnFlight {
  return {
    ...nat.destinationAirport,
    id: icaoCode.toLowerCase(),
    icaoCode,
    type: AirportOnFlightType.DestinationAlternate,
  };
}

const flight = {
  timesheet: nat.timesheet,
  destinationAirport: nat.destinationAirport,
  destinationAlternates: [alternate("KBOS")],
  pilot: null,
};

const seeded = natLoadsheets.preliminary as FlightLoadsheet;
const planFuel = seeded.fuel as FuelBreakdown;

const preliminary: FlightLoadsheet = seeded;

const withoutFlow: FlightLoadsheet = { ...seeded, fuel: { ...planFuel, averageFuelFlow: undefined } };

const finalFuel: FuelBreakdown = { ...planFuel, block: 52.415, extra: 0.76 };

const final: FlightLoadsheet = {
  ...preliminary,
  id: "final",
  revision: 3,
  isFinal: true,
  issuedById: "operations",
  blockFuel: 52.415,
  fuel: finalFuel,
  issuedAt: new Date(Date.now() - 20 * MINUTE),
  finalisedAt: new Date(Date.now() - 20 * MINUTE),
};

const shortHaul = flightFixture({ route: "short", status: FlightStatus.BoardingFinished });

const shortHaulFuel: FuelBreakdown = {
  ...planFuel,
  block: 5.76,
  taxi: 0.2,
  trip: 2.9,
  contingencyAmount: 0.15,
  alternate: 1,
  reserve: 1.1,
  extra: 0.41,
  averageFuelFlow: 3.63,
};

const shortHaulLoadsheet: FlightLoadsheet = { ...seeded, blockFuel: 5.76, fuel: shortHaulFuel };

const shortHaulCruising = flightFixture({ route: "short", status: FlightStatus.InCruise });

const shortHaulReports = (() => {
  const takeoff = takeoffOf(shortHaulCruising).getTime();
  const briefing = structuredClone(shortHaulBriefing);
  const reported = new Map([
    ["PUT", 4_920],
    ["HFD", 4_090],
  ]);

  for (const fix of briefing.route.fixes) {
    const actualOnBoard = reported.get(fix.ident);

    if (actualOnBoard !== undefined) {
      fix.fuelReport = {
        actualOnBoard,
        reportedAt: new Date(takeoff + (fix.elapsedSeconds + 30) * 1000).toISOString(),
      };
    }
  }

  return {
    ...routeBriefingState(briefing),
    takeoffTime: takeoffOf(shortHaulCruising),
    canReportFuel: true,
  };
})();

const cruising = natFlight(FlightStatus.InCruise);

const cruisingFlight = { ...flight, timesheet: cruising.timesheet };

const withoutImportedPlan = (() => {
  const state = natRouteState(nat);

  return state.briefing === null
    ? state
    : {
        ...state,
        briefing: {
          ...state.briefing,
          fuelPlan: null,
          etops:
            state.briefing.etops === null
              ? null
              : {
                  ...state.briefing.etops,
                  points: state.briefing.etops.points.map((point) => ({ ...point, fuel: null })),
                },
        },
      };
})();

const meta = {
  title: "Current flight/Briefing/Preflight/Fuel card",
  component: FlightFuelCard,
  decorators: [atWidth(380)],
  args: {
    flight,
    loadsheets: { preliminary, final: null },
  },
  argTypes: {
    flight: { control: false },
    loadsheets: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Fuel in the preflight briefing, as a tinted card. Block fuel leads, beside a refueller; below it the fuel endurance at the plan's average flow, the planned landing fuel and the final reserve with the alternate it is planned for. The switch reads the preliminary or the final loadsheet and opens on the final once there is one, marking how far block fuel moved from the preliminary. The footer says when the shown loadsheet was issued. The whole card opens the fuel plan in a side panel: the summary figures, how far takeoff fuel sits above the minimum, the fuel breakdown in the flight plan's order (required fuel to the minimum takeoff fuel, then additional fuel, taxi and block), the fuel on board along the route as a chart, and from the flight plan the fuel per flight phase, the ETP sector fuel plan on an ETOPS crossing, the alternate airport fuel plan and what if. In flight the fuel reports join the breakdown and a fuel check, read from them, sits above the chart; the order stays the same. On the Preflight briefing the panel is a briefing document (?document=fuel); on the Operations loadsheet and in flight history the card opens it in place.",
      },
    },
  },
} satisfies Meta<typeof FlightFuelCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PreliminaryLoadsheet: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A seeded FRA–JFK flight before boarding finishes, planned with Boston as the alternate. The landing fuel is block less taxi and trip, since the plan carries no landing figure of its own. Final waits for its loadsheet.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("51.66")).toBeInTheDocument();
    await expect(canvas.getByText("Block fuel on the preliminary loadsheet")).toBeInTheDocument();
    await expect(canvas.getByText("9:28")).toBeInTheDocument();
    await expect(canvas.getByText("8.1")).toBeInTheDocument();
    await expect(canvas.getByText("2.4")).toBeInTheDocument();
    await expect(canvas.getByText("KBOS")).toBeInTheDocument();
    await expect(canvas.getByText(/Rev 2, issued on/)).toBeInTheDocument();
    await expect(canvas.getByRole("button", { name: "Final" })).toBeDisabled();
  },
};

export const FinalLoadsheet: Story = {
  args: { loadsheets: { preliminary, final } },
  parameters: {
    docs: {
      description: {
        story:
          "The final loadsheet came twenty minutes ago with 0.76 t of extra fuel. The card opens on it and marks the change; Preliminary shows the plan with its own issue time.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("52.41")).toBeInTheDocument();
    await expect(canvas.getByText("+0.76")).toBeInTheDocument();
    await expect(canvas.getByText("0.76 t more than the preliminary loadsheet")).toBeInTheDocument();
    await expect(canvas.getByText(/Rev 3, issued on .*by Operations/)).toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Preliminary" }));

    await expect(canvas.getByText("51.66")).toBeInTheDocument();
    await expect(canvas.queryByText("+0.76")).not.toBeInTheDocument();
    await expect(canvas.getByText(/^Rev 2, issued on\s*$/)).toBeInTheDocument();
    await expect(canvas.queryByText(/Rev 3, issued on/)).not.toBeInTheDocument();
  },
};

export const FinalUnchanged: Story = {
  args: { loadsheets: { preliminary, final: { ...final, blockFuel: preliminary.blockFuel, fuel: preliminary.fuel } } },
  parameters: {
    docs: {
      description: {
        story: "The final loadsheet kept the planned block fuel, so the figure carries the no-change mark.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("No change from the preliminary loadsheet")).toBeInTheDocument();
  },
};

export const OpensTheFuelPlan: Story = {
  args: { loadsheets: { preliminary, final } },
  parameters: {
    docs: {
      description: {
        story:
          "The side panel opens on the loadsheet the card shows, leads with block, takeoff and landing fuel, the endurance and how far takeoff fuel sits above the minimum, then the fuel breakdown. The preliminary carries exactly the minimum; the final adds 0.76 t of extra fuel above it. Escape hands focus back to the card.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const opener = canvas.getByRole("button", { name: "Fuel plan" });

    await userEvent.click(canvas.getByRole("button", { name: "Preliminary" }));
    await userEvent.click(opener);

    const panel = await canvas.findByRole("dialog", { name: "Fuel plan" });
    await expect(within(panel).getByRole("button", { name: "Preliminary" })).toHaveAttribute("aria-pressed", "true");
    await expect(within(panel).getAllByText("Takeoff fuel").length).toBeGreaterThan(0);
    await expect(within(panel).getAllByText("50.86").length).toBeGreaterThan(0);
    await expect(within(panel).getByText("Fuel breakdown")).toBeInTheDocument();
    await expect(within(panel).getByText("Minimum takeoff fuel")).toBeInTheDocument();
    await expect(within(panel).getByText("Above minimum takeoff fuel")).toBeInTheDocument();
    await expect(within(panel).getByText("0.00")).toBeInTheDocument();
    await expect(within(panel).getByText("Planned fuel at destination")).toBeInTheDocument();
    await expect(within(panel).queryByText("En-route & reserves")).not.toBeInTheDocument();

    await userEvent.click(within(panel).getByRole("button", { name: "Final" }));

    await expect(within(panel).getAllByText("52.41").length).toBeGreaterThan(0);
    await expect(within(panel).getAllByText("+0.76").length).toBeGreaterThan(0);

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(canvas.queryByRole("dialog")).not.toBeInTheDocument());
    await waitFor(() => expect(opener).toHaveFocus());
  },
};

export const OceanicFuelPlan: Story = {
  args: { loadsheets: { preliminary, final } },
  decorators: [
    (Story) => (
      <RouteBriefingContext.Provider value={natRouteState(nat)}>
        <Story />
      </RouteBriefingContext.Provider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "On a North Atlantic ETOPS flight the fuel plan adds the flight plan's figures: cost index, levels, wind and distance as chips; the fuel on board along the route, with the ETP sector shaded; the fuel per flight phase; the ETP sector fuel plan, from the ETOPS entry point to the exit point, with fuel at the equal-time point against the critical fuel for its diversion; the alternate airport fuel plan; and what a lower level, another cost index or a different zero-fuel weight would cost. The figures are illustrative, derived from the fixture's nav log.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Fuel plan" }));

    const panel = await canvas.findByRole("dialog", { name: "Fuel plan" });
    await expect(within(panel).getByRole("table", { name: "Fuel per flight phase" })).toBeInTheDocument();
    await expect(within(panel).getByText("46.30")).toBeInTheDocument();
    await expect(within(panel).getByRole("img", { name: /Planned fuel on board falls/ })).toBeInTheDocument();

    const sector = within(panel).getByRole("region", { name: "ETP sector fuel plan" });
    await expect(within(sector).getByText("Entry point", { exact: false })).toBeInTheDocument();
    await expect(within(sector).getByText("EINN / CYQX")).toBeInTheDocument();
    await expect(within(sector).getByText("+6.34")).toBeInTheDocument();
    await expect(within(sector).getByText("Burn across")).toBeInTheDocument();

    const alternates = within(panel).getByRole("table", { name: "Alternate airport fuel plan" });
    await expect(within(alternates).getByText("KBOS")).toBeInTheDocument();
    await expect(within(panel).getByRole("table", { name: "What if" })).toBeInTheDocument();
    await expect(within(panel).getByText("2,000 ft lower")).toBeInTheDocument();
    await expect(within(panel).getByText(/of CO₂/)).toBeInTheDocument();
    await expect(within(panel).getByText(/the final loadsheet carries/)).toBeInTheDocument();
  },
};

export const NavLogOnly: Story = {
  args: { loadsheets: { preliminary, final: null } },
  decorators: [
    (Story) => (
      <RouteBriefingContext.Provider value={withoutImportedPlan}>
        <Story />
      </RouteBriefingContext.Provider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "A flight plan imported before the fuel details were: the chart, the phases and the ETP sector come from the nav log alone, fuel at the ETOPS points is read off the nav log between its fixes, and the alternate airport fuel plan and what if are left out.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Fuel plan" }));

    const panel = await canvas.findByRole("dialog", { name: "Fuel plan" });
    await expect(within(panel).getByRole("region", { name: "ETP sector fuel plan" })).toBeInTheDocument();
    await expect(within(panel).getByText("Critical fuel not in the plan")).toBeInTheDocument();
    await expect(within(panel).queryByRole("table", { name: "Alternate airport fuel plan" })).not.toBeInTheDocument();
    await expect(within(panel).queryByRole("table", { name: "What if" })).not.toBeInTheDocument();
  },
};

export const InFlightFuelCheck: Story = {
  args: { flight: cruisingFlight, loadsheets: { preliminary, final } },
  decorators: [
    (Story) => (
      <RouteBriefingContext.Provider value={natRouteState(cruising, 4)}>
        <Story />
      </RouteBriefingContext.Provider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "Over the Atlantic with four fuel reports, the last at 40°W. The fuel check leads: the latest report against the plan, the trend across the reports, the landing fuel that trend projects and its margin over alternate and final reserve, and the next 10° check. The chart adds the reports and the projection. Everything else keeps its preflight order.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Fuel plan" }));

    const panel = await canvas.findByRole("dialog", { name: "Fuel plan" });
    const check = within(panel).getByRole("region", { name: "Fuel check" });
    await expect(within(check).getByText("23.58")).toBeInTheDocument();
    await expect(within(check).getByText("−0.24")).toBeInTheDocument();
    await expect(within(check).getByText(/over plan/)).toBeInTheDocument();
    await expect(within(check).getByText("Over alternate and final reserve")).toBeInTheDocument();
    await expect(within(check).getByText("52N050W")).toBeInTheDocument();
    await expect(within(panel).getByRole("table", { name: "Fuel reports" })).toBeInTheDocument();
    await expect(within(panel).getByText("Fuel breakdown")).toBeVisible();
  },
};

export const ShortHaulFuelPlan: Story = {
  args: {
    flight: { ...flight, timesheet: shortHaul.timesheet, destinationAirport: shortHaul.destinationAirport },
    loadsheets: { preliminary: shortHaulLoadsheet, final: null },
  },
  decorators: [
    (Story) => (
      <RouteBriefingContext.Provider value={routeBriefingState(shortHaulBriefing)}>
        <Story />
      </RouteBriefingContext.Provider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "A 48-minute domestic flight with no ETOPS and no imported fuel details: the chart's time axis steps in quarter hours, and only the sections with data appear.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Fuel plan" }));

    const panel = await canvas.findByRole("dialog", { name: "Fuel plan" });
    await expect(within(panel).getByText("0:30")).toBeInTheDocument();
    await expect(within(panel).getByRole("table", { name: "Fuel per flight phase" })).toBeInTheDocument();
    await expect(within(panel).queryByRole("region", { name: "ETP sector fuel plan" })).not.toBeInTheDocument();
    await expect(within(panel).queryByRole("table", { name: "What if" })).not.toBeInTheDocument();
  },
};

export const EarlyFuelCheck: Story = {
  args: {
    flight: { ...flight, timesheet: shortHaulCruising.timesheet, destinationAirport: shortHaul.destinationAirport },
    loadsheets: { preliminary: shortHaulLoadsheet, final: null },
  },
  decorators: [
    (Story) => (
      <RouteBriefingContext.Provider value={shortHaulReports}>
        <Story />
      </RouteBriefingContext.Provider>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "A domestic flight in cruise with two reports 14 minutes apart: too close for a trend, and no oceanic check ahead, so the fuel check ends after its two tiles.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Fuel plan" }));

    const panel = await canvas.findByRole("dialog", { name: "Fuel plan" });
    const check = within(panel).getByRole("region", { name: "Fuel check" });
    await expect(within(check).getByText("4.09")).toBeInTheDocument();
    await expect(within(check).queryByText(/Burning/)).not.toBeInTheDocument();
    await expect(within(check).queryByText(/Next check/)).not.toBeInTheDocument();
  },
};

export const InTheBriefing: Story = {
  render: (args) => <BriefingFuelCard flight={args.flight} loadsheets={args.loadsheets} href="?document=fuel" />,
  parameters: {
    docs: {
      description: {
        story: "On the Preflight briefing the card links to the fuel plan as a briefing document.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("link", { name: "Fuel plan" })).toHaveAttribute("data-briefing-document", "fuel");
  },
};

export const NoAverageFlow: Story = {
  args: { loadsheets: { preliminary: withoutFlow, final: null } },
  parameters: {
    docs: {
      description: {
        story: "A loadsheet typed without an average fuel flow has no endurance, so the row is left out.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.queryByText("Fuel endurance")).not.toBeInTheDocument();
    await expect(canvas.getByText("Planned landing fuel")).toBeInTheDocument();
  },
};

export const NoFuelBreakdown: Story = {
  args: { loadsheets: { preliminary: { ...preliminary, fuel: null }, final: null } },
  parameters: {
    docs: {
      description: {
        story: "A loadsheet with block fuel alone: the figure leads and the card says there is no breakdown.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("51.66")).toBeInTheDocument();
    await expect(canvas.getByText("This loadsheet carries no fuel breakdown.")).toBeInTheDocument();
  },
};

export const NoLoadsheet: Story = {
  args: { loadsheets: { preliminary: null, final: null } },
  parameters: {
    docs: {
      description: {
        story: "Before the preliminary loadsheet there is no fuel to show, and nothing to open.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("No loadsheet has been issued yet.")).toBeInTheDocument();
    await expect(canvas.queryByRole("button", { name: "Fuel plan" })).not.toBeInTheDocument();
  },
};

export const TwoAlternates: Story = {
  args: { flight: { ...flight, destinationAlternates: [alternate("KBOS"), alternate("KEWR")] } },
  parameters: {
    docs: {
      description: {
        story:
          "A plan with two destination alternates. The flight keeps them in code order, not the plan's, so the card names both rather than guess which one the alternate fuel is for.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("KBOS, KEWR")).toBeInTheDocument();
    await expect(canvas.getByText(/as alternates\)/)).toBeInTheDocument();
  },
};

export const NarrowColumn: Story = {
  args: { loadsheets: { preliminary, final } },
  decorators: [atWidth(260)],
  parameters: {
    docs: {
      description: {
        story:
          "The first column of the loadsheet row on a laptop: too narrow for the refueller, so block fuel leads alone and the alternate wraps under its label.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const alternate = canvas.getByText("KBOS");
    const card = alternate.closest<HTMLElement>("[class*='@container/fuel']");

    await expect(canvas.getByText("Block fuel on the final loadsheet")).toBeVisible();
    await expect(alternate).toBeVisible();
    await expect(card?.scrollWidth).toBeLessThanOrEqual(card?.clientWidth ?? 0);
  },
};
