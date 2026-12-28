import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { ClosestAirports } from "~/features/airport/components/Library/ClosestAirports";
import { kennedy } from "../../fixtures/airportsLibrary";
import { atWidth, CARD_WIDTHS } from "../../support/frames";

const meta = {
  title: "Library/Airports library/Closest airports",
  component: ClosestAirports,
  decorators: [atWidth(CARD_WIDTHS.desktop)],
  args: {
    query: "jfj",
    closest: [{ airport: kennedy, code: "JFK", letter: 2 }],
    renderRow: ({ airport }) => (
      <li key={airport.id} className="p-3">
        {airport.name}
      </li>
    ),
  },
  argTypes: {
    query: { description: "What the pilot has typed." },
    closest: { control: false, description: "The airports it could have meant." },
    renderRow: { control: false, description: "Draws each of them, as the matches are drawn." },
  },
  parameters: {
    docs: { description: { component: "Takes the place of the matches when a search in the library finds nothing." } },
  },
} satisfies Meta<typeof ClosestAirports>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OneLetterAway: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent("JFJ isn’t in the library");
    await expect(canvas.getByRole("list", { name: "One letter away" })).toHaveTextContent("New York JFK");
  },
};

export const NothingClose: Story = {
  args: { query: "atlantis", closest: [] },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("status")).toHaveTextContent("No airport matches “atlantis”");
    await expect(canvas.queryByRole("list")).toBeNull();
  },
};
