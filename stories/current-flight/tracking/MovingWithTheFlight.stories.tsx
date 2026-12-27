import type { Meta, StoryObj } from "@storybook/react-vite";
import { useMemo, useState } from "react";
import { Link, useLocation } from "react-router";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AdsbProvider } from "~/features/adsb/hooks/useAdsbData";
import { FlightStatus } from "~/features/flight";
import { FlightTrackingDashboard } from "~/features/flight/components/Dashboard/Tracking/FlightTrackingDashboard";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { trackFlightPath } from "~/features/flight/model/mapper/trackingView.mapper";
import { TrackingView } from "~/features/flight/model/trackingView.model";
import { UserRole } from "~/features/user/model/user.model";
import { natApi, natBriefing, natCaptain, natFlight, natTrackedFlight } from "../../fixtures/briefing";
import { natDiversion } from "../../fixtures/documents";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { onPage } from "../../support/navigation";

const { id } = natFlight();

const OFF_BLOCK = "Leave the stand";
const DIVERT = "Divert";
const BACK = "Back to Preflight";

function FlightLeavingTheStand() {
  const [status, setStatus] = useState(FlightStatus.BoardingFinished);
  const [isDiverted, setIsDiverted] = useState(false);
  const { pathname } = useLocation();
  const tracked = useMemo(() => {
    const flight = natFlight(status);
    flight.pilot = natCaptain;

    return { ...natTrackedFlight(flight), diversion: isDiverted ? natDiversion() : null };
  }, [status, isDiverted]);

  return (
    <TrackedFlightContext.Provider value={tracked}>
      <AdsbProvider>
        <div className="mb-3 flex gap-4 text-sm">
          <button type="button" className="underline" onClick={() => setStatus(FlightStatus.TaxiingOut)}>
            {OFF_BLOCK}
          </button>
          <button type="button" className="underline" onClick={() => setIsDiverted(true)}>
            {DIVERT}
          </button>
          <Link className="underline" to={trackFlightPath(id, TrackingView.Preflight)}>
            {BACK}
          </Link>
        </div>
        <div className="h-[44rem]">
          <FlightTrackingDashboard flightId={id} viewSlug={pathname.split("/")[3]} tabSlug={undefined} />
        </div>
      </AdsbProvider>
    </TrackedFlightContext.Provider>
  );
}

const meta = {
  title: "Current flight/Tracking/Moving with the flight",
  component: FlightLeavingTheStand,
  decorators: [
    onPage(trackFlightPath(id, TrackingView.Preflight)),
    withApi({
      ...natApi,
      airportService: {
        ...natApi.airportService,
        fetchNotams: async () => [],
      },
      flightService: { ...natApi.flightService, fetchEtopsBriefingByFlightId: async () => natBriefing },
      parkingPositionService: { ...natApi.parkingPositionService, fetchAll: async () => [] },
      gateService: { fetchAll: async () => [] },
    }),
    signedInAs(UserRole.CabinCrew),
  ],
  parameters: {
    docs: {
      story: { inline: false, iframeHeight: 780 },
      description: {
        component:
          "The page follows the flight from view to view, once for each step. A pilot who goes back stays there. While they are touching the screen nothing changes under their hand: a small bar offers the next view.",
      },
    },
  },
} satisfies Meta<typeof FlightLeavingTheStand>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ByItself: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("heading", { name: "Departure airport" })).toBeVisible();
    // A click without a pointer, as when the Transponder reports it.
    canvas.getByRole("button", { name: OFF_BLOCK }).click();
    await waitFor(() => expect(canvas.getByRole("heading", { name: "Taxi out" })).toBeVisible());

    canvas.getByRole("link", { name: BACK }).click();
    await waitFor(() => expect(canvas.getByRole("heading", { name: "Departure airport" })).toBeVisible());
    await expect(canvas.queryByText("Taxi out is ready")).toBeNull();
    await expect(canvas.queryByRole("heading", { name: "Taxi out" })).toBeNull();
  },
};

export const WhileThePilotIsBusy: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("heading", { name: "Departure airport" }));
    canvas.getByRole("button", { name: OFF_BLOCK }).click();
    await waitFor(() => expect(canvas.getByText("Taxi out is ready")).toBeVisible());
    await expect(canvas.getByRole("heading", { name: "Departure airport" })).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "Open" }));
    await waitFor(() => expect(canvas.getByRole("heading", { name: "Taxi out" })).toBeVisible());
  },
};

/** The top bar counts down to the oceanic entry, until the flight turns away from it. */
export const DivertedBeforeTheOcean: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getAllByText("Oceanic entry, MALOT")).not.toHaveLength(0));
    canvas.getByRole("button", { name: DIVERT }).click();
    await waitFor(() => expect(canvas.queryAllByText("Oceanic entry, MALOT")).toHaveLength(0));
  },
};
