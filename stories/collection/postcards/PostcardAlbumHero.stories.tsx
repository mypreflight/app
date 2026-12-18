import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { PostcardAlbumHero } from "~/features/postcard/components/Collection/PostcardAlbumHero";
import { skyPhaseAt } from "~/shared/lib/skyPhase";
import { capeTownPostcard, copenhagenPostcard } from "../../fixtures/postcards";

function inContainer(width: number): Decorator {
  return (Story) => (
    <div className="@container" style={{ width, maxWidth: "100%" }}>
      <Story />
    </div>
  );
}

const meta = {
  title: "Collection/Postcards/Hero",
  component: PostcardAlbumHero,
  decorators: [inContainer(1136)],
  args: {
    latest: copenhagenPostcard(true),
    previous: capeTownPostcard(true, 400),
    count: 66,
    total: 167,
    lifted: false,
    onOpen: fn(),
  },
  argTypes: {
    latest: { control: false, description: "The newest postcard on the page, in front of the stack." },
    previous: { control: false, description: "The one before it, behind it; a blank card when there is none." },
    count: { description: "How many postcards the pilot holds." },
    total: { description: "How many postcards exist." },
    lifted: { description: "Whether the front postcard is open, so it has stepped out of the stack." },
    slotRef: { control: false, description: "The front of the stack, where the ceremony lands a new postcard." },
    onOpen: { control: false, description: "Called with the latest postcard and its print when the front is clicked." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The top of the Postcards page, on the dashboard's sky band, at the time of day it is now where the pilot first
landed in the latest city. The latest city in large type with its flag, country and
the day it arrived, and a stack of paper postcards rising out of the band: its art in front at 4°, the one before at
−5° and a blank back at −11°, fanning out as the pointer comes near. Across the foot, over the clouds, how many cities
the pilot holds out of every one there is and a ruler of one tick per city, filled up to the latest. When the ticks
would be finer than the screen can draw, the ruler becomes two plain bands.
`,
      },
    },
  },
} satisfies Meta<typeof PostcardAlbumHero>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Latest: Story = {
  parameters: {
    docs: { description: { story: "Copenhagen is the latest of 66 postcards out of 167; 101 cities are to go." } },
  },
  play: async ({ canvasElement, args }) => {
    const hero = within(canvasElement);

    await expect(hero.getByRole("heading", { name: "Copenhagen" })).toBeInTheDocument();
    await expect(hero.getByRole("img", { name: "Flag of Denmark" })).toBeInTheDocument();
    await expect(hero.getByText("The latest of your 66 postcards.")).toBeInTheDocument();
    await expect(hero.getByText("101")).toBeInTheDocument();
    await expect(hero.getByRole("img", { name: "66 of 167 cities collected" })).toBeInTheDocument();
    await expect(canvasElement.querySelectorAll("pattern")).toHaveLength(2);
    await expect(canvasElement.querySelector(".sky-band")).toHaveAttribute("data-sky", skyPhaseAt("Europe/Copenhagen"));

    const front = hero.getByRole("button", { name: "See the postcard from Copenhagen larger" });
    const box = front.getBoundingClientRect();
    const pointed = canvasElement.ownerDocument.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
    await expect(front.contains(pointed)).toBe(true);

    await userEvent.click(front);
    await expect(args.onOpen).toHaveBeenCalledWith(args.latest, front);
  },
};

export const LargeCatalogue: Story = {
  args: { count: 66, total: 1284 },
  parameters: {
    docs: {
      description: {
        story: "With 1,284 cities a tick each would be finer than a pixel, so the ruler draws two bands instead.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const hero = within(canvasElement);

    await expect(hero.getByRole("img", { name: "66 of 1,284 cities collected" })).toBeInTheDocument();
    await expect(hero.getByText("1,218")).toBeInTheDocument();
    await expect(canvasElement.querySelector('rect[fill^="url("]')).toBeNull();
  },
};

export const FirstPostcard: Story = {
  args: { latest: capeTownPostcard(true), previous: null, count: 1 },
  parameters: {
    docs: { description: { story: "The first postcard stands in front of two blank cards." } },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Your first postcard.")).toBeInTheDocument();
  },
};

export const NoPostcardsYet: Story = {
  args: { latest: null, previous: null, count: 0 },
  parameters: {
    docs: { description: { story: "Before the first postcard the stack is blank and nothing opens." } },
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".sky-band")).toHaveAttribute("data-sky", "day");
    const hero = within(canvasElement);

    await expect(hero.getByRole("heading", { name: "No postcards yet" })).toBeInTheDocument();
    await expect(hero.queryByRole("button")).toBeNull();
    await expect(hero.getByText("167")).toBeInTheDocument();
  },
};

export const EveryCityCollected: Story = {
  args: { count: 167 },
  parameters: {
    docs: { description: { story: "Every tick is filled and the count says no city is left." } },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Every city collected")).toBeInTheDocument();
  },
};

export const Opened: Story = {
  args: { lifted: true },
  parameters: {
    docs: { description: { story: "While the latest postcard is open it has stepped out of the stack." } },
  },
  play: async ({ canvasElement }) => {
    const front = canvasElement.querySelector<HTMLElement>('[data-print="postcard-copenhagen"]');

    await expect(front).not.toBeNull();
    await expect(getComputedStyle(front as HTMLElement).visibility).toBe("hidden");
  },
};

export const OnAPhone: Story = {
  decorators: [inContainer(366)],
  parameters: {
    docs: {
      description: {
        story: "On a narrow page the stack rises out of the top of the band, above the city, and the text centres.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const hero = within(canvasElement);
    const title = hero.getByRole("heading", { name: "Copenhagen" });
    const front = hero.getByRole("button", { name: "See the postcard from Copenhagen larger" });

    await expect(front.getBoundingClientRect().bottom).toBeLessThan(title.getBoundingClientRect().top + 8);
  },
};
