import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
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
import { CARD_WIDTHS, expectPhonePageFits, onPhonePage } from "../../support/frames";

const meta = {
  title: "Current flight/Debrief/Page",
  component: DebriefView,
  decorators: [signedInAs(UserRole.CabinCrew)],
  args: { flight: debriefedFlight(), diversionAirport: null },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
How the captain flew the takeoff and the landing, from what the Transponder recorded. It is a view of the flight, at
\`/track/:id/debrief\` while the flight is on and at \`/flight-history/:id/debrief\` once it has ended.

1. **Takeoff or landing.** The whole page follows the chosen part. It opens on the landing once there is one.
2. **Replay.** The aircraft over the runway in 3D, with the readings at that moment.
3. **Figures, then the profiles in the order they were flown.** The replay and every chart share one moment, so pointing
   at a chart moves the aircraft, and the replay moves the line on every chart.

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
    await expect(canvas.getByRole("heading", { name: "Touchdown" })).toBeVisible();
    await expect(canvas.getByText("Past the threshold, 10% of the runway")).toBeVisible();
    await expect(canvas.getByText("77% taken out")).toBeVisible();
    await expect(canvas.getByRole("img", { name: /Runway 31L from above/ })).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "50 ft" }));
    await expect(canvas.getByRole("slider", { name: "Seconds from touchdown" })).not.toHaveAttribute(
      "aria-valuetext",
      "0.0 s",
    );
  },
};

export const Takeoff: Story = {
  decorators: [withApi(debriefApi(wholeRecording))],
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(await canvas.findByRole("button", { name: /^Takeoff/ }));
    await expect(canvas.getByRole("heading", { name: "Lift-off" })).toBeVisible();
    await expect(canvas.getByRole("heading", { name: "Climb" })).toBeVisible();
    await expect(canvas.getByText("51% of the runway's length")).toBeVisible();
    await expect(canvas.queryByRole("heading", { name: "Flare" })).toBeNull();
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
    await expect(canvas.getByRole("button", { name: "Landing Not flown yet" })).toBeDisabled();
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
    await expect(canvas.queryByText("Touchdown point")).toBeNull();
    await expect(canvas.queryByRole("heading", { name: "On the runway" })).toBeNull();
    await expect(canvas.getByRole("heading", { name: "Approach" })).toBeVisible();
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
    await within(canvasElement).findByRole("heading", { name: "Approach" });
    await expectPhonePageFits(canvasElement);
  },
};
