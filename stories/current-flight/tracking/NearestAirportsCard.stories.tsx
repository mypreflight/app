import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { NearestAirportsCard } from "~/features/flight/components/Dashboard/Tracking/Card/NearestAirportsCard";
import { nearestToMidAtlantic, overTheAtlantic } from "../../fixtures/airportsLibrary";
import { aircraftAt } from "../../fixtures/trackingViews";
import { withApi } from "../../support/api";
import { atWidth } from "../../support/frames";

const { latitude, longitude } = overTheAtlantic.point;

const meta = {
  title: "Current flight/Tracking/Nearest airports card",
  component: NearestAirportsCard,
  decorators: [atWidth(368), withApi({ airportService: { fetchNearest: async () => nearestToMidAtlantic } })],
  args: { aircraft: aircraftAt(latitude, longitude) },
  parameters: {
    docs: {
      description: {
        component: "The four airports nearest to the aircraft in cruise, with the distance and the bearing to each.",
      },
    },
  },
} satisfies Meta<typeof NearestAirportsCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OverTheOcean: Story = {
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findAllByRole("listitem")).toHaveLength(4);
  },
};

export const CouldNotBeRead: Story = {
  decorators: [withApi({})],
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText("The nearest airports could not be read.")).toBeVisible();
  },
};
