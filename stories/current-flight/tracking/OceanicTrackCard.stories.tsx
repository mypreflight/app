import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { OceanicTrackCard } from "~/features/flight/components/Dashboard/Tracking/Card/OceanicTrackCard";
import { OceanicRouting } from "~/features/route/model/route.model";
import { dateToIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { natBriefing } from "../../fixtures/briefing";
import { BEFORE_THE_ENTRY, crossingFixes, oceanicEntry } from "../../fixtures/trackingViews";
import { onNatFlight } from "../../support/briefing";
import { atWidth } from "../../support/frames";
import { dialogClosed, openedDialog } from "../../support/modal";

const onTrack = { ...natBriefing.oceanicCrossing, routing: OceanicRouting.Track };

const meta = {
  title: "Current flight/Tracking/Oceanic track card",
  component: OceanicTrackCard,
  decorators: [onNatFlight, atWidth(368)],
  args: {
    crossing: onTrack,
    fixes: crossingFixes,
    entry: oceanicEntry(),
    now: BEFORE_THE_ENTRY,
    onSetEntry: fn(),
    hasNextStep: false,
  },
  parameters: {
    docs: {
      description: {
        component: `
The crossing on the Oceanic view: the track's letter in large type, the entry time, and the waypoints with their times,
levels and fuel. A random route has no letter, so its waypoints stand alone. The entry time starts as the flight
plan's; the pilot sets their own in a dialog, and the whole crossing moves with it.`,
      },
    },
  },
} satisfies Meta<typeof OceanicTrackCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnATrack: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Oceanic track" })).toBeVisible();
    await expect(canvas.getByText("E")).toBeVisible();
    await expect(canvas.getByText(/· flight plan/)).toHaveTextContent("in 1h 24m");
    await expect(canvas.getAllByRole("row")).toHaveLength(crossingFixes.length + 1);
  },
};

export const RandomRoute: Story = {
  args: { crossing: { ...onTrack, routing: OceanicRouting.Random, trackId: null } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Random route" })).toBeVisible();
    await expect(canvas.queryByText("Track")).toBeNull();
  },
};

export const AlongATrack: Story = {
  args: { crossing: { ...onTrack, routing: OceanicRouting.TrackGeometry } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/not cleared on the track/)).toBeVisible();
  },
};

export const SettingTheEntryTime: Story = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: /Set time/ }));
    const dialog = await openedDialog(canvasElement);
    const time = dialog.getByLabelText("Time, UTC");

    await userEvent.clear(time);
    await userEvent.type(time, "99");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(dialog.getByRole("alert")).toHaveTextContent("Type four digits");
    await expect(args.onSetEntry).not.toHaveBeenCalled();

    const later = new Date(oceanicEntry().at.getTime() + 9 * 60_000);
    await userEvent.clear(time);
    await userEvent.type(time, dateToIcaoTime(later));
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(args.onSetEntry).toHaveBeenCalledOnce();
    await dialogClosed(canvasElement);
  },
};

export const SetByThePilot: Story = {
  args: { entry: oceanicEntry(6) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/· plan/)).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: /Change/ }));
    const dialog = await openedDialog(canvasElement);
    await userEvent.click(dialog.getByRole("button", { name: "Use the flight plan" }));
    await expect(args.onSetEntry).toHaveBeenCalledWith(null);
    await dialogClosed(canvasElement);
  },
};

export const BeforeTakeoff: Story = {
  args: { status: FlightStatus.TaxiingOut, entry: null } as never,
  parameters: { docs: { description: { story: "Without a takeoff the waypoints count their time from it." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByText(/^\+\d/)).toHaveLength(crossingFixes.length);
  },
};
