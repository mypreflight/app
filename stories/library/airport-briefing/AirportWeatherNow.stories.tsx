import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, within } from "storybook/test";
import type { AirportWeatherReport } from "~/features/airport";
import { AirportWeatherNow } from "~/features/airport/components/Briefing/AirportWeatherNow";
import { WeatherInformationType } from "~/features/airport/model/airport.model";
import { UserRole } from "~/features/user/model/user.model";
import { frankfurtOldWeather, frankfurtRecentWeather, recentReports } from "../../fixtures/airportBriefing";
import { frankfurtWeather } from "../../fixtures/briefing";
import { signedInAs } from "../../support/auth";
import { atWidth } from "../../support/frames";

const metarOf = (content: string): AirportWeatherReport[] =>
  recentReports([
    { ...frankfurtWeather[0], content },
    frankfurtWeather.find(({ informationType }) => informationType === WeatherInformationType.Taf) ??
      frankfurtWeather[1],
  ]);

const meta = {
  title: "Library/Airport briefing/Weather now",
  component: AirportWeatherNow,
  decorators: [atWidth(440), signedInAs(UserRole.CabinCrew)],
  args: { weather: frankfurtRecentWeather },
  parameters: {
    docs: {
      description: {
        component: `
The weather at an airport, read out for a pilot above the reports it was read from: the flight category, how old the
METAR is, one tile per reading (wind with an arrow the way it blows, visibility, clouds, weather, temperature and
the altimeter in both units), the METAR's trend, then the TAF as a timeline of flight categories with its changes in
words. The raw METAR and TAF stay below, and any group the decoder can't read is marked in them rather than guessed.
The switch picks AviationWeather or SayIntentions, starting from the pilot's default. The pinned airports drawer and
the Airports library both show it.
`,
      },
    },
  },
} satisfies Meta<typeof AirportWeatherNow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Recent: Story = {
  parameters: {
    docs: {
      description: { story: "Frankfurt, VFR, with a TAF that turns to thunderstorms for a while this evening." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const readings = within(canvas.getByRole("list", { name: "Readings" })).getAllByRole("listitem");
    await expect(readings).toHaveLength(6);
    await expect(readings[0]).toHaveTextContent("Wind from the west-southwest");
    await expect(canvas.getByText("No significant change expected in the next 2 hours.")).toBeVisible();
    await expect(canvas.getByRole("list", { name: "30% chance" })).toBeVisible();
    await expect(canvas.getByText(/^Becoming/)).toBeVisible();
  },
};

export const FromSayIntentions: Story = {
  parameters: { docs: { description: { story: "The pilot switches to SayIntentions' METAR and TAF." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(
      within(canvas.getByRole("group", { name: "Weather source" })).getByRole("button", { name: /SayIntentions/ }),
    );
    await expect(canvas.getByText(/^EDDF \d{4}50Z 24008KT/)).toBeVisible();
    await expect(canvas.queryByRole("list", { name: "30% chance" })).toBeNull();
  },
};

export const Old: Story = {
  args: { weather: frankfurtOldWeather },
  parameters: {
    docs: {
      description: { story: "Reports from July, as an airport nobody flies to keeps them: the age says how old." },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/days ago$/)).toBeVisible();
  },
};

export const LowCloudAndRain: Story = {
  args: {
    weather: {
      status: "ready",
      reports: metarOf("EDDF 081150Z 22014G26KT 3000 RA BR BKN006 OVC012 14/13 Q1004 TEMPO 1500 +RA"),
    },
  },
  parameters: { docs: { description: { story: "IFR in rain and mist, with a temporary heavier shower." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("IFR", { selector: "section[aria-label='Observation'] *" })).toBeVisible();
    await expect(canvas.getByText(/^Temporarily/)).toBeVisible();
  },
};

export const UnreadGroups: Story = {
  args: {
    weather: { status: "ready", reports: metarOf("EDDF 081150Z 24008KT 9999 FEW035 22/12 Q1018 WS R25L R25L/290095") },
  },
  parameters: {
    docs: {
      description: { story: "Groups the decoder doesn't know stay in the raw METAR, marked as not read." },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/^Not read, shown as reported/)).toHaveTextContent("WS R25L");
  },
};

export const Loading: Story = {
  args: { weather: { status: "loading" } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("status")).toHaveTextContent("Loading weather");
  },
};

export const Failed: Story = {
  args: { weather: { status: "failed" } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Weather could not be loaded right now.")).toBeVisible();
  },
};

export const NoReports: Story = {
  args: { weather: { status: "ready", reports: [] } },
  parameters: { docs: { description: { story: "An airport with no METAR or TAF from the chosen source." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText(/^No METAR from/)).toBeVisible();
    await expect(within(canvasElement).getByText(/^No TAF from/)).toBeVisible();
  },
};
