import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { LibrarySearchBand } from "~/features/airport/components/Library/LibrarySearchBand";

const meta = {
  title: "Library/Airports library/Search band",
  component: LibrarySearchBand,
  args: {
    query: "",
    onQueryChange: fn(),
    total: 1284,
    skyTimezone: "America/New_York",
  },
  argTypes: {
    query: { description: "What the pilot has typed." },
    onQueryChange: { description: "Called with the new query on every keystroke, and with nothing on Escape." },
    total: { description: "How many airports the library holds." },
    skyTimezone: {
      description:
        "Where the sky's time of day is taken: the airport the pilot is at, or the flight's departure or destination.",
    },
  },
  parameters: {
    docs: {
      description: {
        component: `
The top of the Airports library: a sky band at the time of day where the pilot is, with the search over every
airport in the library. Escape clears the search.
`,
      },
    },
  },
  render: function Render(args) {
    const [query, setQuery] = useState(args.query);

    return (
      <LibrarySearchBand
        {...args}
        query={query}
        onQueryChange={(next) => {
          setQuery(next);
          args.onQueryChange(next);
        }}
      />
    );
  },
} satisfies Meta<typeof LibrarySearchBand>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Empty: Story = {
  parameters: { docs: { description: { story: "The page as it opens." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Find an airport" })).toBeVisible();
    await expect(canvas.getByText("Search all 1,284 airports by name, city, IATA or ICAO code.")).toBeVisible();
    await userEvent.type(canvas.getByRole("searchbox", { name: "Search airports" }), "kef");
    await expect(args.onQueryChange).toHaveBeenLastCalledWith("kef");
  },
};

export const Searching: Story = {
  args: { query: "new york" },
  parameters: { docs: { description: { story: "While the pilot searches; Escape clears it." } } },
  play: async ({ canvasElement, args }) => {
    const search = within(canvasElement).getByRole("searchbox", { name: "Search airports" });
    await expect(search).toHaveValue("new york");
    await userEvent.type(search, "{Escape}");
    await expect(args.onQueryChange).toHaveBeenLastCalledWith("");
    await expect(search).toHaveValue("");
  },
};
