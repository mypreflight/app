import type { Decorator, Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { PostcardAlbum } from "~/features/postcard/components/Collection/PostcardAlbum";
import { PostcardAlbumLoader } from "~/features/postcard/components/Collection/PostcardAlbumLoader";
import { albumPostcards, capeTownPostcard } from "../../fixtures/postcards";
import { dialogClosed, openedDialog } from "../../support/modal";

const NOTHING_HELD: ReadonlySet<string> = new Set();
const PAGE_WIDTH = 1136;

const onPage: Decorator = (Story) => (
  <div style={{ width: PAGE_WIDTH, maxWidth: "100%" }}>
    <Story />
  </div>
);

function prints(canvasElement: HTMLElement): string[] {
  return within(canvasElement)
    .getAllByRole("button", { name: /^See the postcard from/ })
    .filter((print) => print.dataset.source === "wall")
    .map(
      (print) => print.getAttribute("aria-label")?.replace("See the postcard from ", "").replace(" larger", "") ?? "",
    );
}

const meta = {
  title: "Collection/Postcards/Album",
  component: PostcardAlbum,
  decorators: [onPage],
  args: {
    collection: albumPostcards(),
    total: 167,
    held: NOTHING_HELD,
  },
  argTypes: {
    collection: { control: false, description: "Every postcard the pilot holds, newest first." },
    total: { description: "How many postcards exist." },
    held: {
      control: false,
      description: "Postcards the envelope ceremony is still opening, kept off the page until they land.",
    },
    slotRef: { control: false, description: "The front of the stack, where the ceremony lands a new postcard." },
  },
  parameters: {
    docs: {
      description: {
        component: `
The pilot's Postcards page. The latest postcard leads on a sky band, its art in front of a stack that rises out of it,
with how many cities the pilot holds out of every one there is and a ruler of a tick per city. Below, every postcard
is a paper print on the wall, newest first or by country, and a search finds a city or a country. The page ends with
blank postcards for the cities still to come, counted but never named. A print opens larger.
`,
      },
    },
  },
} satisfies Meta<typeof PostcardAlbum>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Collection: Story = {
  parameters: {
    docs: {
      description: {
        story: "Ten postcards: Cape Town leads, every print sits on the wall newest first, and 157 cities are to come.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);

    await expect(page.getByRole("heading", { name: "Cape Town" })).toBeInTheDocument();
    await expect(page.getByText("The latest of your 10 postcards.")).toBeInTheDocument();
    await expect(page.getByRole("img", { name: "10 of 167 cities collected" })).toBeInTheDocument();
    await expect(prints(canvasElement)).toEqual([
      "Cape Town",
      "Copenhagen",
      "Liège",
      "Madrid",
      "Venice",
      "Alicante",
      "Lisbon",
      "Toronto",
      "Tallinn",
      "Abu Dhabi",
    ]);
    await expect(page.getByText("cities still to send you a postcard.")).toHaveTextContent(
      "157 cities still to send you a postcard.",
    );
  },
};

export const ByCountry: Story = {
  parameters: {
    docs: {
      description: { story: "By country sorts the wall by country, then by city, without naming a country's gaps." },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);

    await userEvent.click(page.getByRole("button", { name: "By country" }));

    await expect(page.getByRole("button", { name: "By country" })).toHaveAttribute("aria-pressed", "true");
    await expect(prints(canvasElement)).toEqual([
      "Liège",
      "Toronto",
      "Copenhagen",
      "Tallinn",
      "Venice",
      "Lisbon",
      "Cape Town",
      "Alicante",
      "Madrid",
      "Abu Dhabi",
    ]);
  },
};

export const Searching: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The search matches a city or a country, ignoring accents, so liege finds Liège and spain both Spanish cities.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const search = page.getByRole("textbox", { name: "Find a city or country" });

    await userEvent.type(search, "spain");
    await waitFor(() => expect(prints(canvasElement)).toEqual(["Madrid", "Alicante"]));

    await userEvent.clear(search);
    await userEvent.type(search, "liege");
    await waitFor(() => expect(prints(canvasElement)).toEqual(["Liège"]));
    await expect(page.getByRole("heading", { name: "Cape Town" })).toBeInTheDocument();
  },
};

export const NothingMatches: Story = {
  parameters: {
    docs: {
      description: {
        story: "A search with no postcard says so and offers to clear it; it never says whether the city exists.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);

    await userEvent.type(page.getByRole("textbox", { name: "Find a city or country" }), "Paris");
    await expect(await page.findByText("No postcards match your filter")).toBeInTheDocument();

    await userEvent.click(page.getByRole("button", { name: "Clear filter" }));
    await waitFor(() => expect(prints(canvasElement)).toHaveLength(10));
  },
};

export const OpeningAPostcard: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A print opens larger and steps out of the wall while it is open; the arrows go through the prints in the wall's order, and closing puts it back.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);
    const madrid = page.getByRole("button", { name: "See the postcard from Madrid larger" });

    await userEvent.click(madrid);
    const dialog = await openedDialog(canvasElement, "Madrid");
    await expect(madrid).toHaveAttribute("data-lifted", "true");
    await expect(dialog.getByText("7")).toBeInTheDocument();

    await userEvent.keyboard("{ArrowRight}");
    await expect(await openedDialog(canvasElement, "Venice")).toBeTruthy();

    await userEvent.keyboard("{Escape}");
    await dialogClosed(canvasElement);
    await expect(madrid).toHaveAttribute("data-lifted", "false");
  },
};

export const OpeningTheLatest: Story = {
  parameters: {
    docs: { description: { story: "The front of the stack opens the latest postcard too." } },
  },
  play: async ({ canvasElement }) => {
    const front = within(canvasElement)
      .getAllByRole("button", { name: "See the postcard from Cape Town larger" })
      .find((print) => print.dataset.source === "hero");

    await expect(front).toBeDefined();
    await userEvent.click(front as HTMLElement);
    await openedDialog(canvasElement, "Cape Town");
    await expect(front).toHaveAttribute("data-lifted", "true");
  },
};

export const FirstPostcard: Story = {
  args: { collection: [capeTownPostcard(true)] },
  parameters: {
    docs: {
      description: { story: "With one postcard there is nothing to sort or search, so the toolbar stays away." },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);

    await expect(page.getByText("Your first postcard.")).toBeInTheDocument();
    await expect(page.queryByRole("textbox", { name: "Find a city or country" })).toBeNull();
    await expect(prints(canvasElement)).toEqual(["Cape Town"]);
  },
};

export const NoPostcardsYet: Story = {
  args: { collection: [] },
  parameters: {
    docs: {
      description: {
        story: "Before the first postcard the stack is blank, the ruler empty and every city still to come.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);

    await expect(page.getByRole("heading", { name: "No postcards yet" })).toBeInTheDocument();
    await expect(page.getByRole("img", { name: "0 of 167 cities collected" })).toBeInTheDocument();
    await expect(page.queryAllByRole("button", { name: /^See the postcard from/ })).toHaveLength(0);
  },
};

export const EveryCityCollected: Story = {
  args: { total: 10 },
  parameters: {
    docs: {
      description: { story: "Holding every postcard there is, the page ends with the wall: no city is left to come." },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);

    await expect(page.getByText("Every city collected")).toBeInTheDocument();
    await expect(page.queryByText(/still to send you a postcard/)).toBeNull();
  },
};

export const WhileTheCeremonyOpensOne: Story = {
  args: { held: new Set(["postcard-cape-town"]) },
  parameters: {
    docs: {
      description: {
        story:
          "While the envelope ceremony opens Cape Town, it stays off the page until it lands in the stack; it already counts.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = within(canvasElement);

    await expect(page.getByRole("heading", { name: "Copenhagen" })).toBeInTheDocument();
    await expect(page.getByRole("img", { name: "10 of 167 cities collected" })).toBeInTheDocument();
    await expect(prints(canvasElement)).not.toContain("Cape Town");
  },
};

export const Loading: Story = {
  render: () => <PostcardAlbumLoader />,
  parameters: {
    docs: { description: { story: "While the collection loads, the sky band and the first prints pulse in place." } },
  },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector(".sky-band")).not.toBeNull();
    await expect(within(canvasElement).queryAllByRole("button")).toHaveLength(0);
  },
};
