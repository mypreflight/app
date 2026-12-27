import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AirportNotamsCard } from "~/features/flight/components/Dashboard/Tracking/Card/AirportNotamsCard";
import { ClosedGroundCard } from "~/features/flight/components/Dashboard/Tracking/Card/ClosedGroundCard";
import { airportBriefingApi, frankfurtWithOutline } from "../../fixtures/airportBriefing";
import { withApi } from "../../support/api";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Current flight/Tracking/Closed ground and NOTAMs",
  component: ClosedGroundCard,
  decorators: [withApi(airportBriefingApi()), atWidth(368)],
  args: { airport: frankfurtWithOutline },
  parameters: {
    docs: {
      description: {
        component:
          "What a crew reads beside the airport's map. Taxi in lists only what the ATIS and the NOTAMs close; Taxi out and Approach list the airport's NOTAMs in full, in the small type a narrow column gives them.",
      },
    },
  },
} satisfies Meta<typeof ClosedGroundCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Closed at FRA" })).toBeVisible();
    await expect((await canvas.findAllByText(/07L/)).length).toBeGreaterThan(0);
  },
};

export const Notams: Story = {
  render: ({ airport }) => <AirportNotamsCard airport={{ ...frankfurtWithOutline, ...airport }} />,
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "NOTAMs at FRA" })).toBeVisible();
    await expect(await canvas.findByText(/A2841\/26/)).toBeVisible();
  },
};
