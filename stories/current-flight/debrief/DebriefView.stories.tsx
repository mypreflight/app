import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { DebriefView } from "~/features/debrief/components/DebriefView";
import { FlightStatus } from "~/features/flight/model/flight.model";
import { UserRole } from "~/features/user/model/user.model";
import {
  atSimulationRate,
  debriefApi,
  debriefedFlight,
  emptyRecording,
  takeoffRecording,
  wholeRecording,
} from "../../fixtures/debrief";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { atWidth, CARD_WIDTHS, expectPhonePageFits, onPhonePage } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Page",
  component: DebriefView,
  decorators: [atWidth(900), signedInAs(UserRole.CabinCrew)],
  args: { flight: debriefedFlight(), diversionAirport: null },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
How the captain flew the takeoff and the landing, from what the Transponder recorded. It is a view of the flight, at
\`/track/:id/debrief\` while the flight is on and at \`/flight-history/:id/debrief\` once it has ended.

A sky band names the route and gives the times flown. Below it, for the takeoff and the landing:

1. **On the runway.** The path from above and the figures measured from the threshold.
2. **The headline.** Sink rate on a landing, indicated speed on a takeoff.
3. **The profiles, in the order they were flown.** Every chart and the runway share one moment, so
   pointing at one moves the line on all of them. Each chart zooms on its own.

On a desktop the takeoff and the landing share the height below the band, half each. Where the page is narrower than
960px, a switch shows one at a time and the page opens on the landing once there is one.
It states what was flown and never grades it. The recording is private to the captain.`,
      },
    },
  },
} satisfies Meta<typeof DebriefView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Landing: Story = {
  decorators: [withApi(debriefApi(wholeRecording))],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("button", { name: /^Landing/ })).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByRole("heading", { name: / to / })).toBeVisible();
    await expect(canvas.getByRole("heading", { name: "Sink rate at touchdown" })).toBeVisible();
    await waitFor(() => expect(canvas.getByText(/m rollout$/)).toBeVisible());
    await expect(canvas.getByRole("img", { name: /Runway 31L from above/ })).toBeVisible();

    const flare = canvas.getByRole("slider", { name: "Sink rate, pitch and G around touchdown" });
    const atTouchdown = flare.getAttribute("aria-valuenow");
    flare.focus();
    await userEvent.keyboard("{ArrowLeft}");
    await expect(flare).not.toHaveAttribute("aria-valuenow", atTouchdown);
  },
};

export const Takeoff: Story = {
  decorators: [withApi(debriefApi(wholeRecording))],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: /^Takeoff/ }));
    await expect(canvas.getByRole("heading", { name: "Speed at lift-off" })).toBeVisible();
    await expect(canvas.getByRole("heading", { name: "Climb profile" })).toBeVisible();
    await waitFor(() => expect(canvas.getByText(/51% of the runway/)).toBeVisible());
    await expect(canvas.queryByRole("heading", { name: "Flare" })).toBeNull();
    await expect(canvas.getByRole("button", { name: "Takeoff" })).toHaveFocus();
  },
};

export const StillInTheAir: Story = {
  args: { flight: debriefedFlight(FlightStatus.InCruise) },
  decorators: [withApi(debriefApi(takeoffRecording))],
  parameters: {
    docs: { description: { story: "In cruise only the takeoff is recorded. The page asks again every 30 seconds." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByRole("button", { name: /^Takeoff/ })).toHaveAttribute("aria-pressed", "true");
    await expect(canvas.getByRole("button", { name: "Landing" })).toBeDisabled();
    await expect(canvas.getByText("Landing not flown yet")).toBeVisible();
  },
};

export const RunwayNotFound: Story = {
  decorators: [withApi(debriefApi(wholeRecording, false))],
  parameters: {
    docs: { description: { story: "The airport has no matching runway, so nothing is measured against one." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(await canvas.findByText("Runway not found")).toBeVisible();
    await expect(canvas.queryByText(/Crossed the threshold/)).toBeNull();
    await expect(canvas.queryByRole("heading", { name: "On the runway" })).toBeNull();
    await expect(canvas.getByRole("heading", { name: "Approach profile" })).toBeVisible();
  },
};

export const FasterThanRealTime: Story = {
  decorators: [withApi(debriefApi(atSimulationRate(4)))],
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText(/ran at up to 4× here/)).toBeVisible();
  },
};

export const BeforeTakeoff: Story = {
  args: { flight: debriefedFlight(FlightStatus.TaxiingOut) },
  decorators: [withApi({})],
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Nothing to debrief yet")).toBeVisible();
  },
};

export const NothingRecorded: Story = {
  decorators: [withApi(debriefApi(emptyRecording))],
  parameters: {
    docs: { description: { story: "Flown without the Transponder, or with one older than 1.14.0." } },
  },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText("No takeoff or landing recorded")).toBeVisible();
  },
};

export const SomeoneElsesFlight: Story = {
  decorators: [signedInAs(UserRole.Operations, "721ab705-8608-4386-86b4-2f391a3655a7"), withApi({})],
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Only the captain can see this debrief")).toBeVisible();
  },
};

export const LoadFailed: Story = {
  decorators: [withApi({})],
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText("The debrief could not be loaded.")).toBeVisible();
  },
};

export const OnAPhone: Story = {
  decorators: [onPhonePage(CARD_WIDTHS.phone), withApi(debriefApi(wholeRecording))],
  play: async ({ canvasElement }) => {
    await within(canvasElement).findByRole("heading", { name: "Approach profile" });
    await expectPhonePageFits(canvasElement);
  },
};
