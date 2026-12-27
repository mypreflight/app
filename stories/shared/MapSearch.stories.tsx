import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { MapSearch, type MapSearchGroup } from "~/shared/ui/Map/MapSearch";
import { atWidth } from "../support/frames";

const PLACES: MapSearchGroup[] = [
  {
    title: "Stands",
    results: [
      { key: "b37", name: "B37", note: "Terminal 1", choice: "open" },
      { key: "b38", name: "B38", note: "Terminal 1", choice: "chosen" },
    ],
  },
  { title: "Gates", results: [{ key: "gate-b37", name: "B37A", note: null }] },
];

const find = (query: string) =>
  PLACES.map(({ title, results }) => ({
    title,
    results: query === "" ? [] : results.filter(({ name }) => name.includes(query.toUpperCase())),
  }));

const meta = {
  title: "Shared/Map search",
  component: MapSearch,
  decorators: [
    (Story) => (
      <div className="h-80">
        <Story />
      </div>
    ),
    atWidth(352),
  ],
  args: {
    label: "Find a place",
    placeholder: "Stand, gate or taxiway",
    find,
    onShow: fn(),
    onSelect: fn(),
    onClear: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "The search of MyPreflight Maps over any map: a capsule with its results hanging from it as one card. A press on a row shows the place. A place that can be chosen also has Select, and the one chosen now says so.",
      },
    },
  },
} satisfies Meta<typeof MapSearch>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ShowOrSelect: Story = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const field = canvas.getByRole("textbox", { name: "Find a place" });
    await userEvent.type(field, "b3");
    await expect(canvas.getByText("Selected")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Select B37" }));
    await expect(args.onSelect).toHaveBeenCalledWith("b37", "B37");
    await expect(field).toHaveValue("B37");

    await userEvent.click(canvas.getByRole("button", { name: "Clear the search" }));
    await expect(args.onClear).toHaveBeenCalledOnce();
    await userEvent.type(field, "b37a{Enter}");
    await expect(args.onShow).toHaveBeenLastCalledWith("gate-b37", "B37A");
  },
};
