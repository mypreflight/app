import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AirportSignificance } from "~/features/airport/components/Info/AirportSignificance";
import { AerodromeType } from "~/features/airport/model/airport.model";
import { atWidth } from "../../support/frames";

const warsaw = {
  aerodromeType: AerodromeType.InternationalHub,
  annualPassengers: { count: 24_100_000, year: 2025, source: "Eurostat" },
};
const gdansk = {
  aerodromeType: AerodromeType.Commercial,
  annualPassengers: { count: 7_380_000, year: 2025, source: "Eurostat" },
};

const meta = {
  title: "Library/Airports library/Airport significance",
  component: AirportSignificance,
  args: { airport: warsaw },
  decorators: [atWidth(504)],
  parameters: {
    docs: { description: { component: "What kind of airport it is and its passengers a year, on the Info tab." } },
  },
} satisfies Meta<typeof AirportSignificance>;

export default meta;
type Story = StoryObj<typeof meta>;

export const InternationalHub: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("International hub")).toBeVisible();
    await expect(canvas.getByText("24.1 million passengers in 2025")).toBeVisible();
    await expect(canvas.getByText("Source: Eurostat")).toBeVisible();
  },
};

export const Commercial: Story = {
  args: { airport: gdansk },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("7.38 million passengers in 2025")).toBeVisible();
  },
};

/** Under a million the count is written out, and a long source takes a second line. */
export const Local: Story = {
  args: {
    airport: {
      ...gdansk,
      aerodromeType: AerodromeType.Local,
      annualPassengers: { count: 426_540, year: 2024, source: "Airports Authority of India, via Wikipedia" },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("427,000 passengers in 2024")).toBeVisible();
  },
};

/** 999,600 rounds up to a million, which is then written as one. */
export const JustUnderAMillion: Story = {
  args: { airport: { ...gdansk, annualPassengers: { count: 999_600, year: 2025, source: "Eurostat" } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("1 million passengers in 2025")).toBeVisible();
  },
};

/** Nobody publishes a count for many business jet airports, so nothing is said about it. */
export const WithoutCount: Story = {
  args: { airport: { ...gdansk, aerodromeType: AerodromeType.Business, annualPassengers: null } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Business jet airport")).toBeVisible();
    await expect(canvas.queryByText(/passengers/)).toBeNull();
  },
};

/** Without a type the passengers still say what they are. */
export const WithoutType: Story = {
  args: { airport: { ...gdansk, aerodromeType: null } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("Passengers")).toBeVisible();
    await expect(canvas.getByText("7.38 million passengers in 2025")).toBeVisible();
  },
};

/** An airport just imported has neither, and the card has no empty place for them. */
export const Unsorted: Story = {
  args: { airport: { ...gdansk, aerodromeType: null, annualPassengers: null } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector("p")).toBeNull();
  },
};
