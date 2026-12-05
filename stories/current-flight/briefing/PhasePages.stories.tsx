import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { FlightStatus } from "~/features/flight";
import { ArrivalBriefing } from "~/features/flight/components/Briefing/ArrivalBriefing";
import { EnRouteBriefing } from "~/features/flight/components/Briefing/EnRouteBriefing";
import { PreflightBriefing } from "~/features/flight/components/Briefing/PreflightBriefing";
import { BriefingPhase } from "~/features/flight/model/briefingPhase.model";
import { natApi } from "../../fixtures/briefing";
import { GROUND_HANDLING_SCENARIOS } from "../../fixtures/groundHandling";
import { withApi } from "../../support/api";
import { NAT_STATUSES, type NatArgs, onNatFlight } from "../../support/briefing";
import { atWidth } from "../../support/frames";

type PageArgs = NatArgs & { phase: BriefingPhase };

function PhasePage({ phase }: PageArgs) {
  if (phase === BriefingPhase.Preflight) {
    return <PreflightBriefing documentHref={(document) => `#${document}`} />;
  }

  return phase === BriefingPhase.EnRoute ? <EnRouteBriefing navLogHref="#nav-log" /> : <ArrivalBriefing />;
}

const meta = {
  title: "Current flight/Briefing/Phase pages",
  component: PhasePage,
  decorators: [onNatFlight, withApi(natApi), atWidth(1180)],
  args: {
    phase: BriefingPhase.Preflight,
    status: FlightStatus.CheckedIn,
    reports: 0,
    groundHandling: null,
  },
  argTypes: {
    phase: { control: "inline-radio", options: Object.values(BriefingPhase) },
    status: { control: "select", options: NAT_STATUSES },
    reports: { control: { type: "range", min: 0, max: 6 }, description: "Oceanic fixes already reported, in cruise." },
    groundHandling: {
      control: "select",
      options: [null, ...GROUND_HANDLING_SCENARIOS],
      description:
        "What GSX last reported for boarding (before off-block) or deboarding (from on-block), or null when it reported nothing.",
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          "`PreflightBriefing`, `EnRouteBriefing` and `ArrivalBriefing` on LH82, the seeded Frankfurt to New York flight across NAT track E. Weather, manifest, runway and stand come from seeded data served by the story; other requests are not served.",
      },
    },
  },
} satisfies Meta<typeof PhasePage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Preflight: Story = {};

export const OceanicBeforeDeparture: Story = {
  args: { phase: BriefingPhase.EnRoute },
};

export const OceanicInCruise: Story = {
  args: { phase: BriefingPhase.EnRoute, status: FlightStatus.InCruise, reports: 3 },
};

export const Arrival: Story = {
  args: { phase: BriefingPhase.Arrival, status: FlightStatus.InCruise, reports: 6 },
};

export const PreflightOnALaptop: Story = {
  decorators: [atWidth(900)],
};

export const PreflightWhileBoarding: Story = {
  args: { status: FlightStatus.BoardingStarted, groundHandling: "estimate" },
  parameters: {
    docs: {
      description: {
        story:
          "Boarding in progress with the GSX integration on: the boarding card opens the second column, above the fuel and loadsheet.",
      },
    },
  },
};

export const ArrivalWhileDeboarding: Story = {
  args: { phase: BriefingPhase.Arrival, status: FlightStatus.OffboardingStarted, groundHandling: "estimate" },
  parameters: {
    docs: {
      description: {
        story: "Deboarding in progress with the GSX integration on: the deboarding card opens the second column.",
      },
    },
  },
};
