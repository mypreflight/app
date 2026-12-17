import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { PostcardWall } from "~/features/postcard/components/Collection/PostcardWall";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { albumPostcards, capeTownPostcard, copenhagenPostcard } from "../../fixtures/postcards";

const meta = {
  title: "Collection/Postcards/Wall",
  component: PostcardWall,
  decorators: [
    (Story) => (
      <div className="@container" style={{ width: 1136, maxWidth: "100%" }}>
        <Story />
      </div>
    ),
  ],
  args: {
    postcards: albumPostcards(),
    lifted: null,
    onOpen: fn(),
  },
  argTypes: {
    postcards: { control: false, description: "The postcards to hang, in the order the page shows them." },
    lifted: { control: false, description: "The postcard open in the viewer, whose print has stepped out." },
    onOpen: { control: false, description: "Called with a postcard and its print when the print is clicked." },
  },
  parameters: {
    docs: {
      description: {
        component: `
Every postcard as a paper print: the art on cream paper with 4px corners and the paper lift, each tilted a little and
always by the same amount, so the wall never reshuffles as it is searched. Beneath, the city, the day it arrived and
the country with its flag. Pointing at a print straightens and lifts it; clicking opens it larger. Four columns on a
wide page, three and then two as it narrows.
`,
      },
    },
  },
} satisfies Meta<typeof PostcardWall>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Prints: Story = {
  parameters: {
    docs: { description: { story: "Ten prints, four to a row, each with its city, date, flag and country." } },
  },
  play: async ({ canvasElement, args }) => {
    const wall = within(canvasElement);
    const copenhagen = copenhagenPostcard(true);
    const print = wall.getByRole("button", { name: "See the postcard from Copenhagen larger" });

    await expect(wall.getAllByRole("button")).toHaveLength(10);
    await expect(wall.getByText(dateToIcaoDate(new Date(copenhagen.awardedAt)))).toBeInTheDocument();
    await expect(wall.getByRole("img", { name: "Flag of Denmark" })).toBeInTheDocument();
    await expect(getComputedStyle(print).rotate).not.toBe("none");

    await userEvent.click(print);
    await expect(args.onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: copenhagen.id }), print);
  },
};

export const OneOpen: Story = {
  args: { lifted: "postcard-copenhagen" },
  parameters: {
    docs: { description: { story: "Copenhagen is open in the viewer, so its print has stepped out of the wall." } },
  },
  play: async ({ canvasElement }) => {
    const print = canvasElement.querySelector<HTMLElement>('[data-print="postcard-copenhagen"]');

    await expect(print).not.toBeNull();
    await expect(getComputedStyle(print as HTMLElement).visibility).toBe("hidden");
  },
};

export const ArtUnreachable: Story = {
  args: {
    postcards: [{ ...capeTownPostcard(true), imageUrl: "data:image/png;base64,bm90IGFuIGltYWdl" }],
  },
  parameters: {
    docs: { description: { story: "Art that doesn't load keeps the print's shape and says so." } },
  },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(within(canvasElement).getByText("Art unreachable")).toBeInTheDocument());
  },
};

export const OnAPhone: Story = {
  decorators: [
    (Story) => (
      <div className="@container" style={{ width: 366 }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: { description: { story: "On a phone the prints hang two to a row." } },
  },
  play: async ({ canvasElement }) => {
    const [first, second, third] = within(canvasElement).getAllByRole("button");

    await expect(first?.getBoundingClientRect().top).toBeCloseTo(second?.getBoundingClientRect().top ?? 0, -1);
    await expect(third?.getBoundingClientRect().top).toBeGreaterThan(first?.getBoundingClientRect().bottom ?? 0);
  },
};
