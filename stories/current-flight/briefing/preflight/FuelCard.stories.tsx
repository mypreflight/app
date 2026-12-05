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
  LoadsheetKind,
} from "~/features/flight/model/flight.model";
import { RouteBriefingContext } from "~/features/route/hooks/useRouteBriefing";
import { natFlight, natLoadsheets, natRouteState } from "../../../fixtures/briefing";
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
};

const seeded = natLoadsheets.preliminary as FlightLoadsheet;
const planFuel = seeded.fuel as FuelBreakdown;

const preliminary: FlightLoadsheet = {
  ...seeded,
  fuel: { ...planFuel, averageFuelFlow: 7.6, maxTanks: 98.4 },
};

const finalFuel: FuelBreakdown = { ...(preliminary.fuel as FuelBreakdown), block: 72.4, extra: 0.76 };

const final: FlightLoadsheet = {
  ...preliminary,
  id: "final",
  kind: LoadsheetKind.Final,
  revision: 1,
  blockFuel: 72.4,
  fuel: finalFuel,
  issuedAt: new Date(Date.now() - 20 * MINUTE),
};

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
          "Fuel in the preflight briefing, as a tinted card. Block fuel leads, beside a refueller; below it the fuel endurance at the plan's average flow, the planned landing fuel and the final reserve with the alternate it is planned for. The switch reads the preliminary or the final loadsheet and opens on the final once there is one, marking how far block fuel moved from the preliminary. The footer says when the shown loadsheet was issued. The whole card opens the fuel plan in a side panel: the summary figures, the full build-up with the tank gauge, the fuel reports in flight, and from the flight plan the fuel by phase and, on an oceanic flight, the crossing. On the Preflight briefing the panel is a briefing document (?document=fuel); on the Operations loadsheet and in flight history the card opens it in place.",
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

    await expect(canvas.getByText("71.64")).toBeInTheDocument();
    await expect(canvas.getByText("Block fuel on the preliminary loadsheet")).toBeInTheDocument();
    await expect(canvas.getByText("9:26")).toBeInTheDocument();
    await expect(canvas.getByText("10.1")).toBeInTheDocument();
    await expect(canvas.getByText("2.9")).toBeInTheDocument();
    await expect(canvas.getByText("KBOS")).toBeInTheDocument();
    await expect(canvas.getByText(/Plan issued/)).toBeInTheDocument();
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

    await expect(canvas.getByText("72.40")).toBeInTheDocument();
    await expect(canvas.getByText("+0.76")).toBeInTheDocument();
    await expect(canvas.getByText("0.76 t more than the preliminary loadsheet")).toBeInTheDocument();
    await expect(canvas.getByText(/Final issued/)).toBeInTheDocument();

    await userEvent.click(canvas.getByRole("button", { name: "Preliminary" }));

    await expect(canvas.getByText("71.64")).toBeInTheDocument();
    await expect(canvas.queryByText("+0.76")).not.toBeInTheDocument();
    await expect(canvas.getByText(/Plan issued/)).toBeInTheDocument();
    await expect(canvas.queryByText(/Final issued/)).not.toBeInTheDocument();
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
          "The side panel opens on the loadsheet the card shows, leads with block, takeoff and landing fuel and the endurance, then the full build-up. Escape hands focus back to the card.",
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
    await expect(within(panel).getByText("Takeoff fuel")).toBeInTheDocument();
    await expect(within(panel).getByText("70.84")).toBeInTheDocument();
    await expect(within(panel).getByText("En-route & reserves")).toBeInTheDocument();
    await expect(within(panel).getByText("Planned fuel at destination")).toBeInTheDocument();

    await userEvent.click(within(panel).getByRole("button", { name: "Final" }));

    await expect(within(panel).getAllByText("72.40").length).toBeGreaterThan(0);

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
          "On a North Atlantic flight the fuel plan follows the build-up with the plan's fuel by phase, to the top of climb, the top of descent and the destination, and the oceanic crossing: fuel at the entry and exit points against the minimum, and the burn, time and distance across.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "Fuel plan" }));

    const panel = await canvas.findByRole("dialog", { name: "Fuel plan" });
    await expect(within(panel).getByRole("table", { name: "Fuel by phase" })).toBeInTheDocument();
    await expect(within(panel).getByText("46.30")).toBeInTheDocument();
    await expect(within(panel).getByRole("region", { name: "Oceanic crossing fuel" })).toBeInTheDocument();
    await expect(within(panel).getByText("Burn across")).toBeInTheDocument();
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
  args: { loadsheets: { preliminary: seeded, final: null } },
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

    await expect(canvas.getByText("71.64")).toBeInTheDocument();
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
};
