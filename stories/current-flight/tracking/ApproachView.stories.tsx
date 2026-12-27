import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { ApproachView } from "~/features/flight/components/Dashboard/Tracking/View/ApproachView";
import { UserRole } from "~/features/user/model/user.model";
import { natApi, natFlight } from "../../fixtures/briefing";
import { minutesFromNow, NOW } from "../../fixtures/trackingViews";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { onNatFlight } from "../../support/briefing";

const meta = {
  title: "Current flight/Tracking/Approach view",
  component: ApproachView,
  decorators: [
    onNatFlight,
    withApi({ ...natApi, airportService: { ...natApi.airportService, fetchNotams: async () => [] } }),
    signedInAs(UserRole.CabinCrew),
  ],
  args: {
    flight: natFlight(FlightStatus.InCruise),
    now: NOW,
    isCurrent: true,
    notices: null,
    topOfDescent: minutesFromNow(22),
  },
  parameters: {
    docs: {
      description: {
        component:
          "Laid out like Preflight, with no map: what a crew prepares the approach from comes first, then the arrival airport, and on the right the landing figures, the NOTAMs and the alternates.",
      },
    },
  },
} satisfies Meta<typeof ApproachView>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PreparingTheApproach: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Top of descent")).toBeVisible();
    await expect(canvas.getByText("in 22m")).toBeVisible();
    await expect(canvas.getByRole("heading", { name: "Arrival airport" })).toBeVisible();
    await expect(canvas.queryByRole("button", { name: "Vertical profile" })).toBeNull();
    await expect(canvas.queryByText("Ground speed")).toBeNull();
  },
};
