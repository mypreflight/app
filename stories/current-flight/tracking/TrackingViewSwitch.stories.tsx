import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { TrackingViewSwitch } from "~/features/flight/components/Dashboard/Tracking/Header/TrackingViewSwitch";
import { TaxiInIcon, TaxiOutIcon } from "~/features/flight/components/Dashboard/Tracking/taxiIcons";
import { TrackingView } from "~/features/flight/model/trackingView.model";
import { UserRole } from "~/features/user/model/user.model";
import { natCaptain, natFlight, openView } from "../../fixtures/briefing";
import { signedInAs } from "../../support/auth";
import { atWidth, CARD_WIDTHS } from "../../support/frames";

const flight = natFlight();
flight.pilot = natCaptain;

const meta = {
  title: "Current flight/Tracking/View switch",
  component: TrackingViewSwitch,
  decorators: [signedInAs(UserRole.CabinCrew), atWidth(CARD_WIDTHS.phone)],
  args: { trackingView: openView(flight, TrackingView.Approach), flight },
  parameters: {
    docs: {
      description: {
        component:
          "The flight's views on a phone and a tablet, in the order a crew lives them. The row scrolls sideways and keeps the open view in the middle. From `md` up the side menu lists them instead.",
      },
    },
  },
} satisfies Meta<typeof TrackingViewSwitch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnApproach: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("link", { name: /Approach/ })).toHaveAttribute("aria-current", "page");
    await expect(canvas.getByRole("link", { name: /Taxi in/ })).toBeInTheDocument();
  },
};

export const TaxiIcons: Story = {
  render: () => (
    <div className="flex items-center gap-6 text-gray-700 dark:text-gray-200">
      <span className="flex items-center gap-2">
        <TaxiOutIcon /> Taxi out
      </span>
      <span className="flex items-center gap-2">
        <TaxiInIcon /> Taxi in
      </span>
    </div>
  ),
};
