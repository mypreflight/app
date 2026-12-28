import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AirportInfo } from "~/features/airport/components/Info/AirportInfo";
import { AerodromeType } from "~/features/airport/model/airport.model";
import { frankfurt } from "../../fixtures/frankfurt";
import { atWidth } from "../../support/frames";

const HUB = {
  aerodromeType: AerodromeType.InternationalHub,
  annualPassengers: { count: 63_200_000, year: 2025, source: "Eurostat" },
  location: frankfurt.location,
  timezone: frankfurt.timezone,
};

const meta = {
  title: "Library/Airports library/Info",
  component: AirportInfo,
  decorators: [atWidth(504)],
  args: { airport: HUB },
  argTypes: { airport: { control: false, description: "The airport the page is about." } },
  parameters: {
    docs: {
      description: {
        component: `
The first tab of an airport in the library, as on MyPreflight Maps: what kind of airport it is, its passengers a year
with who counted them, and today's sunrise and sunset in its local time. The local time itself is in the header above.
An airport without a type or a count leaves them out.
`,
      },
    },
  },
} satisfies Meta<typeof AirportInfo>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InternationalHub: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("International hub")).toBeVisible();
    await expect(canvas.getByText("63.2 million passengers in 2025")).toBeVisible();
    await expect(canvas.getByText("Source: Eurostat")).toBeVisible();
    await expect(canvas.getByText("Sunrise")).toBeVisible();
    await expect(canvas.getByText("Sunset")).toBeVisible();
  },
};

export const WithoutCount: Story = {
  args: { airport: { ...HUB, aerodromeType: AerodromeType.Business, annualPassengers: null } },
  parameters: { docs: { description: { story: "Nobody publishes a count for many business jet airports." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Business jet airport")).toBeVisible();
    await expect(canvas.queryByText(/passengers/)).toBeNull();
  },
};

export const WithoutType: Story = {
  args: { airport: { ...HUB, aerodromeType: null, annualPassengers: { ...HUB.annualPassengers, count: 999_600 } } },
  parameters: { docs: { description: { story: "Without a type the passengers still say what they are." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Passengers")).toBeVisible();
    await expect(canvas.getByText("1 million passengers in 2025")).toBeVisible();
  },
};

export const JustImported: Story = {
  args: { airport: { ...HUB, aerodromeType: null, annualPassengers: null } },
  parameters: { docs: { description: { story: "An airport just imported has neither, so only the sun is left." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByText("Passengers")).toBeNull();
    await expect(canvas.getByText("Sunrise")).toBeVisible();
  },
};
