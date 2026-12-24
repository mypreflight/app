import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { type ComponentProps } from "react";
import { expect, userEvent, within } from "storybook/test";
import { AirportAtisNow } from "~/features/airport/components/Briefing/AirportAtisNow";
import type { AirportWeather } from "~/features/airport/hooks/useAirportWeather";
import { useAtisChoice } from "~/features/airport/hooks/useAtisChoice";
import { WeatherSource } from "~/features/airport/model/airport.model";
import { UserRole } from "~/features/user/model/user.model";
import { frankfurtLayoutRunways, frankfurtOldWeather, frankfurtRecentWeather } from "../../fixtures/airportBriefing";
import { closure, notamClosures } from "../../fixtures/closures";
import { signedInAs } from "../../support/auth";
import { atWidth } from "../../support/frames";

const runway07C = frankfurtLayoutRunways.find(({ designator }) => designator === "07C");
const runway07L = frankfurtLayoutRunways.find(({ designator }) => designator === "07L");
const closed07L = closure("07L", "ATIS K", { text: "Runway 7 left closed" });
const closingWeather: AirportWeather =
  frankfurtRecentWeather.status === "ready"
    ? {
        status: "ready",
        reports: frankfurtRecentWeather.reports.map((report) =>
          report.source === WeatherSource.SayIntentions
            ? { ...report, content: `${report.content} Runway 7 left closed.`, closures: [closed07L] }
            : report,
        ),
      }
    : frankfurtRecentWeather;

function AtisNowOnPage(props: Omit<ComponentProps<typeof AirportAtisNow>, "choice">) {
  return <AirportAtisNow {...props} choice={useAtisChoice(props.weather, null)} />;
}

const meta = {
  title: "Library/Airport briefing/ATIS now",
  component: AtisNowOnPage,
  decorators: [atWidth(440), signedInAs(UserRole.CabinCrew)],
  args: {
    weather: frankfurtRecentWeather,
    runways: frankfurtLayoutRunways,
    ownRunway: null,
    notams: { status: "ready", value: notamClosures(null) },
  },
  parameters: {
    docs: {
      description: {
        component: `
The airport's ATIS: its letter in words, the source and when it was published, a table titled "Runways in use" with
the runways it puts in use for arrivals and departures, and the text below. Each runway shows the METAR wind as an
arrow across the runway and as the wind chip the flight briefing uses, with the head or tailwind and the crosswind; a
tailwind is orange. An airport with separate arrival and departure ATIS shows both. On the pinned airports drawer,
the runway the pilot's flight plans to use is listed too, marked "Not in use" when the ATIS uses another, or
"Closed by" with the ATIS or the NOTAM that closes it. The switch
picks the source, starting from the pilot's default ATIS source, for the page's map too. An ATIS more than 6 hours
old keeps its text and says its age, but no longer which runways are in use or closed.
`,
      },
    },
  },
} satisfies Meta<typeof AtisNowOnPage>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OneAtis: Story = {
  parameters: {
    docs: { description: { story: "SayIntentions' Frankfurt Kilo: arrivals on 25L, departures on 25C and 18." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Information Kilo")).toBeVisible();
    const inUse = within(canvas.getByRole("list", { name: "Runways in use" })).getAllByRole("listitem");
    const designators = inUse.map((row) => row.textContent?.match(/^\d{2}[LCR]?/)?.[0]);
    await expect(designators).toHaveLength(3);
    await expect(designators).toEqual(expect.arrayContaining(["25L", "25C", "18"]));
    await expect(inUse.find((row) => row.textContent?.startsWith("25L"))).toHaveTextContent(/Wind: headwind/);
  },
};

export const ArrivalAndDepartureAtis: Story = {
  parameters: {
    docs: { description: { story: "atis.guru's separate arrival (T) and departure (R) ATIS." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      within(canvas.getByRole("group", { name: "ATIS source" })).getByRole("button", { name: /Real/ }),
    );
    await expect(canvas.getByText(/Information Tango$/)).toBeVisible();
    await expect(canvas.getByText(/Information Romeo$/)).toBeVisible();
  },
};

export const YourRunwayNotInUse: Story = {
  args: { ownRunway: runway07C === undefined ? null : { runway: runway07C, end: "departure" } },
  parameters: {
    docs: {
      description: {
        story: "The flight plans to leave from 07C while the ATIS uses 25C and 18: 07C is listed with a tailwind.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const row = within(canvasElement)
      .getAllByRole("listitem")
      .find((item) => item.textContent?.startsWith("07C"));
    await expect(row).toHaveTextContent("Not in use");
    await expect(row).toHaveTextContent("Your departure runway");
    await expect(row).toHaveTextContent(/Wind: tailwind/);
  },
};

export const YourRunwayClosed: Story = {
  args: {
    weather: closingWeather,
    ownRunway: runway07L === undefined ? null : { runway: runway07L, end: "departure" },
  },
  parameters: {
    docs: {
      description: {
        story:
          "The ATIS says runway 7 left is closed, and the flight plans to leave from 07L: it is marked closed by ATIS K.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const row = within(canvasElement)
      .getAllByRole("listitem")
      .find((item) => item.textContent?.startsWith("07L"));
    await expect(row).toHaveTextContent("Closed by ATIS K");
    await expect(row).not.toHaveTextContent("Not in use");
  },
};

export const InUseButClosedByNotam: Story = {
  args: { notams: { status: "ready", value: notamClosures(null, "07C", "25C") } },
  parameters: {
    docs: { description: { story: "ATIS K departs from 25C while a NOTAM closes it, so the row says both." } },
  },
  play: async ({ canvasElement }) => {
    const row = within(canvasElement)
      .getAllByRole("listitem")
      .find((item) => item.textContent?.startsWith("25C"));
    await expect(row).toHaveTextContent("Closed by NOTAM A2841/26");
    await expect(row).toHaveTextContent("Departures");
  },
};

export const Old: Story = {
  args: {
    weather: frankfurtOldWeather,
    ownRunway: runway07C === undefined ? null : { runway: runway07C, end: "departure" },
  },
  parameters: {
    docs: {
      description: {
        story: "Nobody has read Frankfurt's ATIS for days: the text stays, its age beside it, and no runway is listed.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Information Kilo")).toBeVisible();
    await expect(canvas.getByText(/days old$/)).toBeVisible();
    await expect(canvas.queryByRole("list", { name: "Runways in use" })).toBeNull();
  },
};

export const NoAtis: Story = {
  args: { weather: { status: "ready", reports: [] } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("No ATIS for this airport right now.")).toBeVisible();
  },
};
