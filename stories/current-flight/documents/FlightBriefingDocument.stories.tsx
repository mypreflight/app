import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React, { type ReactNode, useState } from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { FlightBriefingDocument } from "~/features/flight/components/Briefing/FlightBriefingDocument";
import {
  TrackedFlightContext,
  type TrackedFlightContextType,
  useTrackedFlight,
} from "~/features/flight/hooks/useTrackedFlight";
import { BriefingDocument } from "~/features/flight/model/briefingDocument.model";
import type { SpecialServiceRequest } from "~/features/flight/model/flight.model";
import { natManifest } from "../../fixtures/briefing";
import {
  captainedBy,
  documentApi,
  natCaptain,
  natDelayRequest,
  natDiversion,
  natEmergency,
  natEvents,
} from "../../fixtures/documents";
import { withApi } from "../../support/api";
import { type NatArgs, onNatFlight } from "../../support/briefing";
import { openedDialog } from "../../support/modal";

type DocumentArgs = NatArgs & { document: BriefingDocument; onClose: () => void };

type Panel = Awaited<ReturnType<typeof openedDialog>>;

type TrackedChange = (tracked: TrackedFlightContextType) => Partial<TrackedFlightContextType>;

function Document({ document, onClose }: DocumentArgs) {
  const [request, setRequest] = useState<SpecialServiceRequest | null>(null);

  return (
    <FlightBriefingDocument
      document={document}
      pilRequest={request}
      onPilRequestChange={setRequest}
      onClose={onClose}
    />
  );
}

type RetrackedProps = {
  change: TrackedChange;
  children: ReactNode;
};

function Retracked({ change, children }: RetrackedProps) {
  const tracked = useTrackedFlight();

  return (
    <TrackedFlightContext.Provider value={{ ...tracked, ...change(tracked) }}>{children}</TrackedFlightContext.Provider>
  );
}

function tracking(change: TrackedChange): Decorator {
  return (Story) => (
    <Retracked change={change}>
      <Story />
    </Retracked>
  );
}

function opensWith(title: string, shows: (panel: Panel) => Promise<void>): Story["play"] {
  return async ({ canvasElement, args }) => {
    const panel = await openedDialog(canvasElement, title);

    await shows(panel);
    await expect(args.onClose).not.toHaveBeenCalled();

    await userEvent.keyboard("{Escape}");

    await waitFor(() => expect(args.onClose).toHaveBeenCalledOnce());
  };
}

const meta = {
  title: "Current flight/Documents/Briefing document",
  component: Document,
  decorators: [onNatFlight, withApi(documentApi)],
  args: {
    document: BriefingDocument.Pil,
    status: FlightStatus.InCruise,
    reports: 3,
    onClose: fn(),
  },
  argTypes: {
    document: { control: "select", options: Object.values(BriefingDocument) },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, iframeHeight: 640 },
      description: {
        component:
          "Picks the panel for a briefing document and fills it with today's panel for that data: nav log, OFP, fuel plan, runway analysis, NOTOC, PIL, cargo, crew, timesheet, activity log, delay report, emergencies and diversions. The pilot opens one from the briefing's document buttons, the records strip or a card (`?document=` in the URL); each panel takes its own title and width, holds focus while open, and Escape, the close button or a click on the page closes it. LH82 FRA–JFK in cruise, seeded, with its OFP, NOTOC, cargo manifest and crew served; the activity log, delay report and emergencies stories add their own records.",
      },
    },
  },
} satisfies Meta<typeof Document>;

export default meta;

type Story = StoryObj<typeof meta>;

export const NavLog: Story = {
  args: { document: BriefingDocument.NavLog },
  parameters: {
    docs: {
      description: {
        story:
          "The filed plan fix by fix, between the departure and arrival ends with their runways and procedures. Three oceanic fuel reports are in.",
      },
    },
  },
  play: opensWith("Nav log", async (panel) => {
    await expect(await panel.findByRole("button", { name: "MALOT" })).toBeVisible();
    await expect(panel.getByRole("button", { name: "TINIK" })).toBeVisible();
    await expect(panel.queryByText("No nav log")).toBeNull();
  }),
};

export const Ofp: Story = {
  name: "OFP",
  args: { document: BriefingDocument.Ofp },
  parameters: {
    docs: {
      description: {
        story:
          "SimBrief's operational flight plan as it was released, with the release number and time read from the plan and its PDF to download.",
      },
    },
  },
  play: opensWith("OFP", async (panel) => {
    await expect(await panel.findByText("Operational flight plan")).toBeVisible();
    await expect(panel.getByText(/^Release 2, issued/)).toBeVisible();
    await expect(panel.getByText(/FRANKFURT RHEIN\/MAIN-NEW YORK JFK/)).toBeInTheDocument();
    await expect(panel.getByText(/PLANNED FUEL/)).toBeInTheDocument();
  }),
};

export const FuelPlan: Story = {
  args: { document: BriefingDocument.Fuel },
  parameters: {
    docs: {
      description: {
        story:
          "The fuel on the preliminary loadsheet against the plan: block, takeoff and landing fuel, the oceanic fuel check and the fuel per phase. No final loadsheet yet, so Final is off.",
      },
    },
  },
  play: opensWith("Fuel plan", async (panel) => {
    await expect(panel.getByRole("button", { name: "Preliminary" })).toHaveAttribute("aria-pressed", "true");
    await expect(panel.getByRole("button", { name: "Final" })).toBeDisabled();
    await expect(panel.getByText("Planned landing fuel")).toBeVisible();
    await expect(panel.getByText("Fuel endurance")).toBeVisible();
    await expect(panel.getByText("Above minimum takeoff fuel")).toBeVisible();
  }),
};

export const RunwayAnalysis: Story = {
  args: { document: BriefingDocument.RunwayAnalysis },
  parameters: {
    docs: {
      description: {
        story: "SimBrief's takeoff and landing report for the plan, with the report number and time it was issued.",
      },
    },
  },
  play: opensWith("Runway analysis", async (panel) => {
    await expect(await panel.findByText("Takeoff and landing report")).toBeVisible();
    await expect(panel.getByText(/^Report 1, issued/)).toBeVisible();
    await expect(panel.getByText("[ Runway analysis ]")).toBeVisible();
    await expect(panel.getByText(/TAKEOFF DATA/)).toBeInTheDocument();
  }),
};

export const Notoc: Story = {
  name: "NOTOC",
  args: { document: BriefingDocument.Notoc },
  parameters: {
    docs: {
      description: {
        story:
          "The preliminary notification to captain: no dangerous goods, the special loads in the hold and the special category passengers by seat, with the PDF to download.",
      },
    },
  },
  play: opensWith("NOTOC", async (panel) => {
    await expect(await panel.findByText("Notification to captain")).toBeVisible();
    await expect(panel.getByText("LH82")).toBeVisible();
    await expect(panel.getByText("No dangerous goods loaded")).toBeVisible();
    await expect(panel.getByRole("button", { name: /^Special load/ })).toBeVisible();
    await expect(panel.getByRole("button", { name: /^Special category passengers/ })).toBeVisible();
  }),
};

export const PassengerInformationList: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Every passenger of the manifest with seat, name and special service, filtered by request, beside the seat map of the cabin layout it was seated against.",
      },
    },
  },
  play: opensWith("Passenger information list", async (panel) => {
    await expect(await panel.findByRole("combobox", { name: "Request" })).toHaveDisplayValue("All passengers");
    await expect(panel.getAllByRole("row").slice(1)).toHaveLength(natManifest.length);
  }),
};

export const Cargo: Story = {
  args: { document: BriefingDocument.Cargo },
  parameters: {
    docs: {
      description: {
        story:
          "The cargo manifest: what is aboard, each unit and its shipments, reconciliation, load advisories, cold chain, unload sequence and what was left behind. The A330-900 carries no curated hold data here, so the units are listed without positions.",
      },
    },
  },
  play: opensWith("Cargo", async (panel) => {
    await expect(await panel.findByRole("heading", { name: "Cargo aboard" })).toBeVisible();
    await expect(panel.getByRole("heading", { name: "Shipments" })).toBeVisible();
    await expect(panel.getAllByText("PMC73012LH").length).toBeGreaterThan(0);
    await expect(panel.getAllByText("Influenza vaccines, chilled").length).toBeGreaterThan(0);
    await expect(await panel.findByText("Nothing was left behind")).toBeVisible();
  }),
};

export const Crew: Story = {
  args: { document: BriefingDocument.Crew },
  decorators: [tracking(({ flight }) => ({ flight: flight === null ? null : captainedBy(flight, natCaptain) }))],
  parameters: {
    docs: {
      description: {
        story:
          "The crew list: the captain in command, the operating and relief first officers, the purser and eleven flight attendants, with souls on board from the loadsheet's passengers.",
      },
    },
  },
  play: opensWith("Crew", async (panel) => {
    await expect(await panel.findByText("Felix Wagner")).toBeVisible();
    await expect(panel.getByText(natCaptain.name)).toBeVisible();
    await expect(panel.getByText("Captain · In command")).toBeVisible();
    await expect(panel.getByText("Claudia Richter")).toBeVisible();
    await expect(panel.getByText("3 + 12")).toBeVisible();
  }),
};

export const Timesheet: Story = {
  args: { document: BriefingDocument.Timesheet },
  parameters: {
    docs: {
      description: {
        story:
          "The scheduled, estimated, predicted and actual timesheets. In cruise, off-block and takeoff are in and the pilot can still report predicted times.",
      },
    },
  },
  play: opensWith("Timesheet", async (panel) => {
    await expect(panel.getByText("Scheduled timesheet")).toBeVisible();
    await expect(panel.getByText("Estimated timesheet")).toBeVisible();
    await expect(panel.getByText("Predicted timesheet")).toBeVisible();
    await expect(panel.getByText("Actual timesheet")).toBeVisible();
  }),
};

export const ActivityLog: Story = {
  args: { document: BriefingDocument.Activity },
  decorators: [tracking(({ flight }) => ({ events: flight === null ? [] : natEvents(flight) }))],
  parameters: {
    docs: {
      description: {
        story:
          "Everything recorded on the flight, from Operations registering the plan to the detected takeoff, filtered by who recorded it.",
      },
    },
  },
  play: opensWith("Activity log", async (panel) => {
    await expect(panel.getByText("Flight plan registered")).toBeVisible();
    await expect(panel.getByText("Crew checked in")).toBeVisible();
    await expect(panel.getByText("Off-block reported")).toBeVisible();
    await expect(panel.getByText("Detected automatically")).toBeVisible();

    await userEvent.click(panel.getByRole("button", { name: "Operations" }));

    await expect(panel.queryByText("Flight plan registered")).toBeNull();
    await expect(panel.getByText("Crew checked in")).toBeVisible();
  }),
};

export const DelayReport: Story = {
  args: { document: BriefingDocument.Delay },
  decorators: [tracking(({ flight }) => ({ delayRequest: flight === null ? null : natDelayRequest(flight) }))],
  parameters: {
    docs: {
      description: {
        story:
          "The flight left 18 minutes late: 10 are allocated to ATC startup and accepted, 5 to fuelling await Operations, and 3 are still unallocated, so the pilot can file another report.",
      },
    },
  },
  play: opensWith("Delay report", async (panel) => {
    await expect(panel.getByText("18 min")).toBeVisible();
    await expect(panel.getByText("15 min")).toBeVisible();
    await expect(panel.getByText("3 min")).toBeVisible();
    await expect(panel.getByText("Awaiting Operations review")).toBeVisible();
    await expect(panel.getByRole("button", { name: "File delay report" })).toBeEnabled();
  }),
};

export const EmergenciesAndDiversions: Story = {
  args: { document: BriefingDocument.Emergencies },
  decorators: [
    tracking(() => {
      const emergency = natEmergency();

      return { emergencies: [emergency], activeEmergency: emergency, diversion: natDiversion() };
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "A medical PAN PAN over the Atlantic and the diversion to Gander it led to, beside the flight's alternate airports. Both are open, so neither can be declared again.",
      },
    },
  },
  play: opensWith("Emergencies and diversions", async (panel) => {
    await expect(panel.getByText("Active emergency")).toBeVisible();
    await expect(panel.getByText("Active diversion")).toBeVisible();
    await expect(panel.getByText("YQX")).toBeVisible();
    await expect(panel.queryByRole("button", { name: "Declare emergency" })).toBeNull();
    await expect(panel.queryByRole("button", { name: "Report diversion" })).toBeNull();
  }),
};
