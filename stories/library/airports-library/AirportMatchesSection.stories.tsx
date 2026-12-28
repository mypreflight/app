import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { AirportMatchesSection } from "~/features/airport/components/Library/AirportMatchesSection";
import { atNewYork, libraryAirports } from "../../fixtures/airportsLibrary";
import { atWidth, CARD_WIDTHS } from "../../support/frames";
import { pinning, storedPins, withPinnedAirports } from "../../support/pins";

const meta = {
  title: "Library/Airports library/Matches",
  component: AirportMatchesSection,
  decorators: [withPinnedAirports, atWidth(CARD_WIDTHS.desktop)],
  beforeEach: pinning([]),
  args: {
    airports: libraryAirports,
    query: "new york",
    anchor: atNewYork,
  },
  argTypes: {
    airports: { control: false, description: "Every airport in the library." },
    query: { description: "What the pilot has typed." },
    anchor: { control: false, description: "Where the pilot is, which the distances are measured from." },
  },
  parameters: {
    docs: {
      description: {
        component: `
While the pilot searches, the matches take the place of the flight, the pinned airports and the nearest list. An
airport matches on its IATA or ICAO code, name or city: exact codes first, then the closest names. At most 50 are
listed, with how many match in all. When none does, the closest airports are offered, as on MyPreflight Maps. Each shows its distance from the pilot when that is known.
`,
      },
    },
  },
} satisfies Meta<typeof AirportMatchesSection>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ByCity: Story = {
  parameters: { docs: { description: { story: "A search by city." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("1 airport")).toBeVisible();
    const [row] = canvas.getAllByRole("listitem");
    await expect(row).toHaveTextContent("JFK");
    await expect(row).toHaveTextContent("Here");
    await expect(row.querySelector("mark")).toHaveTextContent("New York");
    await userEvent.click(canvas.getByRole("button", { name: "Pin JFK" }));
    await waitFor(() => expect(storedPins().map(({ icaoCode }) => icaoCode)).toEqual(["KJFK"]));
  },
};

export const ByCode: Story = {
  args: { query: "ei" },
  parameters: { docs: { description: { story: "A search by part of a code, with several matches." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const rows = canvas.getAllByRole("listitem");
    await expect(rows.length).toBeGreaterThan(1);
    await expect(canvas.getByText(`${rows.length} airports`)).toBeVisible();
    await expect(rows[0]).toHaveTextContent("nm");
  },
};

export const WithoutMarks: Story = {
  args: { query: "órly" },
  parameters: { docs: { description: { story: "Marks and capitals don't count in a search." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getAllByRole("listitem")[0]).toHaveTextContent("ORY");
    await expect(within(canvasElement).getAllByRole("listitem")[0].querySelector("mark")).toHaveTextContent("Orly");
  },
};

export const OneLetterAway: Story = {
  args: { query: "jfj" },
  parameters: {
    docs: {
      description: {
        story:
          "A code one letter from a real one lists the airports it could be, with the letter that differs in bold.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent("JFJ isn’t in the library");
    await expect(canvas.getByText("Did you mean one of these?")).toBeVisible();
    const [row] = within(canvas.getByRole("list", { name: "One letter away" })).getAllByRole("listitem");
    await expect(row).toHaveTextContent("JFK");
    await expect(row.querySelector("b")).toHaveTextContent("K");
  },
};

export const MisspelledName: Story = {
  args: { query: "philadelfia" },
  parameters: { docs: { description: { story: "A misspelled city lists the closest names." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const [row] = within(canvas.getByRole("list", { name: "Closest names" })).getAllByRole("listitem");
    await expect(row).toHaveTextContent("PHL");
  },
};

export const NoMatch: Story = {
  args: { query: "zzzzzz" },
  parameters: { docs: { description: { story: "A search nothing in the library matches." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("0 airports")).toBeVisible();
    await expect(canvas.getByRole("status")).toBeVisible();
    await expect(canvas.getByText(/An airport joins the library when a flight plan uses it\./)).toBeVisible();
  },
};
