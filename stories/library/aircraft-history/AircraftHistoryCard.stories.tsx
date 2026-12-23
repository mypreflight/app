import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AircraftHistoryCard } from "~/features/aircraft/components/History/AircraftHistoryCard";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import {
  daysAgo,
  divertedAircraft,
  homeBaseAircraft,
  movedAircraft,
  movedAircraftLeftOn,
  noArtAircraft,
  unconfirmedCheckedInAircraft,
  unknownLocationAircraft,
  withYouAircraft,
} from "../../fixtures/aircraftHistory";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Library/Aircraft history/Aircraft card",
  component: AircraftHistoryCard,
  decorators: [atWidth(272)],
  args: { entry: movedAircraft },
  argTypes: {
    entry: { description: "One airframe the pilot has flown, with every flight on it, the latest check-in first." },
  },
  parameters: {
    docs: {
      description: {
        component: `
One airframe in the line-up: the aircraft's art standing in its plate, the registration, type and livery, the routes
flown with it, the flights and block time, when it was first and last flown, and where it is now against where the
pilot left it. The whole card opens the aircraft's page.
`,
      },
    },
  },
} satisfies Meta<typeof AircraftHistoryCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const MovedSinceYouLeftIt: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Another crew or a ferry has moved the aircraft since the pilot's last flight on it. Flown once, it shows the one day it flew.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const link = canvas.getByRole("link", { name: /^N728AN, Boeing 777-300ER\. Now at New York JFK/ });
    await expect(link).toHaveAttribute("href", "/aircraft-history/30a0d850-5440-436d-95a2-fa8fdc79f715");
    await expect(canvas.getByText("Stand Up To Cancer (2023)")).toBeVisible();
    await expect(canvas.getByRole("list", { name: "Routes flown" })).toHaveTextContent("BOStoPHL");
    await expect(canvas.getByText("1h 31m")).toBeVisible();
    await expect(canvas.getByText("Flown").nextElementSibling).toHaveTextContent(dateToIcaoDate(daysAgo(6)));
    await expect(canvas.queryByText("First flown")).toBeNull();
    await expect(canvas.getByText("JFK")).toBeVisible();
    await expect(canvas.getByText(/Left at/)).toHaveTextContent(`Left at PHL ${dateToIcaoDate(movedAircraftLeftOn)}`);
  },
};

export const WhereYouLeftIt: Story = {
  args: { entry: homeBaseAircraft },
  parameters: {
    docs: {
      description: {
        story:
          "A home-base aircraft flown four times on three routes: the card names two routes and counts the rest, and the aircraft still stands where the pilot left it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Flights")).toBeVisible();
    await expect(canvas.getByText("4")).toBeVisible();
    await expect(canvas.getByText("5h 19m")).toBeVisible();
    await expect(canvas.getByText("and 1 more route")).toBeVisible();
    await expect(canvas.getByText(dateToIcaoDate(daysAgo(21)))).toBeVisible();
    await expect(canvas.getByText(dateToIcaoDate(daysAgo(8)))).toBeVisible();
    await expect(canvas.getByText("Where you left it")).toBeVisible();
  },
};

export const FlyingNow: Story = {
  args: { entry: withYouAircraft },
  parameters: {
    docs: {
      description: { story: "The pilot is flying the aircraft now: it has no landing yet, so no block time either." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText(/With you on/)).toHaveTextContent("With you on AA4918");
    await expect(canvas.getByText("Flying now")).toBeVisible();
    await expect(canvas.getByText("not recorded yet")).toBeInTheDocument();
  },
};

export const CheckedInUnconfirmed: Story = {
  args: { entry: unconfirmedCheckedInAircraft },
  parameters: {
    docs: {
      description: {
        story:
          "Checked in on an aircraft Operations haven't confirmed yet, before off-block: nothing has been flown, so one line says it is not yet off block.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Unconfirmed")).toBeVisible();
    await expect(canvas.getByText("Checked in")).toBeVisible();
    await expect(canvas.getByText("First flown").nextElementSibling).toHaveTextContent("Not yet off block");
    await expect(canvas.queryByText("Last flown")).toBeNull();
  },
};

export const LocationNotRecorded: Story = {
  args: { entry: unknownLocationAircraft },
  parameters: { docs: { description: { story: "The aircraft has no last airport on record." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Location not recorded")).toBeVisible();
    await expect(canvas.getByText(/Left at/)).toHaveTextContent("Left at FRA");
  },
};

export const Diverted: Story = {
  args: { entry: divertedAircraft },
  parameters: {
    docs: {
      description: {
        story: "The last flight diverted: the route and where it was left name the airport it landed at.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("list", { name: "Routes flown" })).toHaveTextContent("FRAtoPHL");
    await expect(canvas.getByText("Where you left it")).toBeVisible();
  },
};

export const TypeWithoutArt: Story = {
  args: { entry: noArtAircraft },
  parameters: {
    docs: { description: { story: "A type the app has no art for: the plate carries its ICAO type designator." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("GLF6")).toBeInTheDocument();
    await expect(canvasElement.querySelector("img")).toBeNull();
  },
};
