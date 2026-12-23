import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AircraftHistoryHero } from "~/features/aircraft/components/History/AircraftHistoryHero";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import {
  daysAgo,
  homeBaseAircraft,
  movedAircraft,
  movedAircraftLeftOn,
  noArtAircraft,
  unconfirmedCheckedInAircraft,
  withYouAircraft,
} from "../../fixtures/aircraftHistory";
import { atWidth, CARD_WIDTHS, expectPhonePageFits, onPhonePage } from "../../support/frames";

const meta = {
  title: "Library/Aircraft history/Aircraft hero",
  component: AircraftHistoryHero,
  decorators: [atWidth(1096)],
  args: { entry: homeBaseAircraft },
  argTypes: {
    entry: { description: "The airframe, with every flight the pilot has flown on it." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The top of an aircraft's page: the registration, type, airline and livery on a sky band, the aircraft standing on the
band's cloud rule, and below the rule the flights, block time, when it was first and last flown and where it is now.
While the pilot is flying it, a link opens the flight.
`,
      },
    },
  },
} satisfies Meta<typeof AircraftHistoryHero>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WhereYouLeftIt: Story = {
  parameters: { docs: { description: { story: "A home-base aircraft, still where the pilot left it." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "N724AN" })).toBeVisible();
    await expect(canvas.getByText("Boeing 777-300ER")).toBeVisible();
    await expect(canvas.getByText("Heritage TWA (2019)")).toBeVisible();
    await expect(canvas.getByText("First flown").nextElementSibling).toHaveTextContent(dateToIcaoDate(daysAgo(21)));
    await expect(canvas.getByText("Last flown").nextElementSibling).toHaveTextContent(dateToIcaoDate(daysAgo(8)));
    await expect(canvas.getByText(`Now at ${homeBaseAircraft.lastAirport?.name}, where you left it.`)).toBeVisible();
  },
};

export const MovedSinceYouLeftIt: Story = {
  args: { entry: movedAircraft },
  parameters: { docs: { description: { story: "The aircraft has moved on since the pilot's last flight on it." } } },
  play: async ({ canvasElement }) => {
    await expect(
      within(canvasElement).getByText(
        `Now at ${movedAircraft.lastAirport?.name}. You left it at ${movedAircraft.flights[0]?.landingAirport?.name} on ${dateToIcaoDate(movedAircraftLeftOn)}.`,
      ),
    ).toBeVisible();
  },
};

export const FlyingNow: Story = {
  args: { entry: withYouAircraft },
  parameters: { docs: { description: { story: "The pilot is flying it now: a link opens the flight." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("With you on AA4918, flying now.")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Open AA4918" })).toHaveAttribute(
      "href",
      "/track/5f2c6e3d-9b4a-4d18-8e72-1a3c9f5b8d04",
    );
  },
};

export const CheckedInUnconfirmed: Story = {
  args: { entry: unconfirmedCheckedInAircraft },
  parameters: {
    docs: { description: { story: "An unconfirmed aircraft the pilot has checked in on but not yet flown." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Unconfirmed")).toBeVisible();
    await expect(canvas.getByText("Block time").nextElementSibling).toHaveTextContent("–");
    await expect(canvas.getByText("With you on LH83, checked in.")).toBeVisible();
  },
};

export const TypeWithoutArt: Story = {
  args: { entry: noArtAircraft },
  parameters: { docs: { description: { story: "A type the app has no art for: the band carries the text alone." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Gulfstream G650")).toBeVisible();
    await expect(canvasElement.querySelector("picture")).toBeNull();
  },
};

export const OnAPhone: Story = {
  decorators: [onPhonePage(CARD_WIDTHS.phone)],
  parameters: {
    docs: {
      description: {
        story:
          "On a phone the text is centred, the aircraft stands on the rule below it and the figures stand two by two.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("heading", { name: "N724AN" })).toBeVisible();
    await expectPhonePageFits(canvasElement);
  },
};
