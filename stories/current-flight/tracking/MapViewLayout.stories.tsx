import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { TrackingProfile } from "~/features/flight/components/Dashboard/Tracking/Profile/TrackingProfile";
import { FloatingWindow } from "~/features/flight/components/Dashboard/Tracking/View/FloatingWindow";
import { MapViewLayout } from "~/features/flight/components/Dashboard/Tracking/View/MapViewLayout";
import { plannedProfile } from "~/features/flight/model/calculation/verticalProfile.calculation";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { natBriefing, natFlight, takeoffOf } from "../../fixtures/briefing";
import { syntheticTrack } from "../../fixtures/flights";
import { atWidth, CARD_WIDTHS } from "../../support/frames";

const CARDS_SHOWN = "tracking-view-cards";
const flight = natFlight();
const track = syntheticTrack(flight, 0.45);
const ground = <div className="h-full bg-sky-100 dark:bg-slate-800" />;

const meta = {
  title: "Current flight/Tracking/Map view layout",
  component: MapViewLayout,
  decorators: [
    (Story) => (
      <div className="h-[40rem]">
        <Story />
      </div>
    ),
    atWidth(1080),
  ],
  args: {
    label: "Oceanic briefing",
    map: ground,
    children: <TintedCard title="Oceanic track">The view's cards</TintedCard>,
  },
  beforeEach: () => {
    window.localStorage.removeItem(CARDS_SHOWN);

    return () => window.localStorage.removeItem(CARDS_SHOWN);
  },
  parameters: {
    docs: {
      description: {
        component:
          "Every view with a map: the map, and its cards outside it on the right, or below it where there is no room. The strip between them folds the cards away to give the map the whole width, and the device remembers that. What opens over the map, such as the vertical profile, is a window inside it.",
      },
    },
  },
} satisfies Meta<typeof MapViewLayout>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FoldingTheCards: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const strip = canvas.getByRole("button", { name: "Oceanic briefing" });
    await expect(canvas.getByRole("complementary", { name: "Oceanic briefing" })).toBeVisible();
    await userEvent.click(strip);
    await expect(strip).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryByRole("complementary")).toBeNull();
    await userEvent.click(strip);
    await expect(canvas.getByRole("complementary", { name: "Oceanic briefing" })).toBeVisible();
  },
};

export const ProfileOverTheMap: Story = {
  args: {
    map: (
      <>
        {ground}
        <FloatingWindow onCover={fn()}>
          <TrackingProfile
            profile={{
              flight,
              path: track,
              planned: plannedProfile(natBriefing.route.fixes, takeoffOf(flight)),
              isDrawable: true,
            }}
            cursorIndex={null}
            onCursorChange={fn()}
            onClose={fn()}
          />
        </FloatingWindow>
      </>
    ),
  },
  play: async ({ canvasElement }) => {
    const close = within(canvasElement).getByRole("button", { name: "Close the vertical profile" });
    await waitFor(() => expect(close).toBeVisible());
  },
};

export const OnAPhone: Story = { decorators: [atWidth(CARD_WIDTHS.phone)] };
