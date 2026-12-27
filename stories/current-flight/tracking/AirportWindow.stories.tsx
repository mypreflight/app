import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { AirportWindow } from "~/features/flight/components/Dashboard/Tracking/Map/AirportWindow";
import type { EtopsAirport } from "~/features/route/model/route.model";
import { UserRole } from "~/features/user/model/user.model";
import { airportBriefingApi, frankfurtWithOutline } from "../../fixtures/airportBriefing";
import { natBriefing } from "../../fixtures/briefing";
import { aircraftAt, etopsAirports } from "../../fixtures/trackingViews";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Current flight/Tracking/Airport window",
  component: AirportWindow,
  decorators: [withApi(airportBriefingApi()), signedInAs(UserRole.CabinCrew), atWidth(352)],
  args: {
    airport: frankfurtWithOutline,
    plan: null,
    aircraft: aircraftAt(51.4, -2.1),
    onClose: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "An airport's window inside the route's map, opened from a dot, the search or the ETOPS card: how far it is and in what direction, what the flight plan says of it as an ETOPS airport, its METAR and its runways.",
      },
    },
  },
} satisfies Meta<typeof AirportWindow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AnyAirport: Story = {
  play: async ({ canvasElement, args }) => {
    const airport = within(within(canvasElement).getByRole("region", { name: frankfurtWithOutline.name }));
    await waitFor(() => expect(airport.getByText("From you")).toBeVisible());
    await expect(await airport.findByText(/^07L\/25R/)).toBeVisible();
    await expect(await airport.findByText(/^EDDF \d{6}Z/)).toBeVisible();
    await userEvent.click(airport.getByRole("button", { name: "Close the airport" }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

export const EtopsAirportOfThePlan: Story = {
  args: { airport: etopsAirports[0], plan: natBriefing.etops?.airports[0] as EtopsAirport },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await waitFor(() => expect(canvas.getByText("ETOPS, from the flight plan")).toBeVisible());
    await expect(await canvas.findByText("No METAR for this airport.")).toBeVisible();
  },
};
