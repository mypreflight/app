import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { Continent } from "~/features/airport/model/airport.model";
import { PostcardArtModal } from "~/features/postcard/components/PostcardArtModal";
import { type PlacedPostcard, PostcardStatus } from "~/features/postcard/model/postcard.model";
import { openedDialog } from "../../support/modal";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const DRAWING = `<svg xmlns="http://www.w3.org/2000/svg" width="1152" height="1536" viewBox="0 0 1152 1536"><rect width="1152" height="1536" fill="#f3dcb4"/><circle cx="820" cy="380" r="150" fill="#ef9a48"/><path d="M0 1080 L260 820 L420 960 L640 700 L900 980 L1152 860 V1536 H0 Z" fill="#7a8f6a"/><rect x="180" y="1100" width="220" height="300" fill="#b5523b"/><rect x="520" y="1040" width="160" height="360" fill="#d9b26f"/></svg>`;

const ART = `data:image/svg+xml,${encodeURIComponent(DRAWING)}`;

function ago(milliseconds: number): string {
  return new Date(Date.now() - milliseconds).toISOString();
}

const drawn: PlacedPostcard = {
  id: "0b6f4c2e-9a1d-4f58-8e37-5c2d1a9b7f40",
  city: { id: "7e1c5a9d-3b42-4f86-a0d7-2c9e6b1f4a58", name: "Kraków" },
  country: { code: "PL", name: "Poland" },
  continent: Continent.Europe,
  imageUrl: ART,
  width: 1152,
  height: 1536,
  status: PostcardStatus.Ready,
  statusChangedAt: ago(3.5 * DAY),
  failureReason: null,
  heldBy: 12,
};

const beingDrawn: PlacedPostcard = {
  ...drawn,
  id: "5d2a8e6f-1c47-4b93-9f05-8a3e7c2d1b69",
  city: { id: "c4f9a2b7-6e13-4d58-b2a0-9f7e1d3c5a86", name: "Gdańsk" },
  imageUrl: null,
  width: null,
  height: null,
  status: PostcardStatus.Pending,
  statusChangedAt: ago(4.5 * MINUTE),
  heldBy: 1,
};

const failed: PlacedPostcard = {
  ...drawn,
  id: "9e3b7d1f-4a26-4c85-8d19-6f2b5e8a3c07",
  city: { id: "2a8d6f4c-9b15-4e73-a6c2-1d9f3b7e5a40", name: "Łódź" },
  imageUrl: null,
  width: null,
  height: null,
  status: PostcardStatus.Failed,
  statusChangedAt: ago(2.5 * HOUR),
  failureReason:
    "The generator took the art but never delivered it to postcards/3f9c1e7a-5b28-4d64-9a0e-7c2b8d4f6e13.jpg",
  heldBy: 0,
};

const unreachable: PlacedPostcard = {
  ...drawn,
  imageUrl: "data:image/png;base64,AAAA",
};

function figure(dialog: Awaited<ReturnType<typeof openedDialog>>, label: string) {
  return dialog.getByText(label).nextElementSibling;
}

const meta = {
  title: "Operations/Postcards/Postcard art",
  component: PostcardArtModal,
  args: {
    postcard: drawn,
    close: fn(),
    onReplace: fn(),
  },
  argTypes: {
    postcard: { control: false },
    close: { control: false },
    onReplace: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from a postcard's art on the Postcards page, for Operations. It shows the art large, titled with the city, and below it the state of the art, how many pilots hold the postcard, the size it was drawn at, how long it has been drawing or since it last changed, and the country. A failed drawing says why. Replace art hands the postcard over to Replace art, except while the art is still being drawn.",
      },
    },
  },
} satisfies Meta<typeof PostcardArtModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Drawn: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Kraków's art was drawn three days ago at 1152×1536, and twelve pilots hold the postcard. Operations choose to replace it.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Kraków");
    await expect(dialog.getByRole("img", { name: "Postcard art for Kraków" })).toHaveAttribute("src", ART);
    await expect(dialog.getByText("Ready")).toBeInTheDocument();
    await expect(figure(dialog, "Held by")).toHaveTextContent("12");
    await expect(figure(dialog, "Drawn at")).toHaveTextContent("1152×1536");
    await expect(figure(dialog, "Changed")).toHaveTextContent("3 d");
    await expect(dialog.getByRole("img", { name: "Flag of Poland" })).toBeInTheDocument();
    await expect(dialog.getByText("Poland")).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: "Replace art" }));

    await expect(args.onReplace).toHaveBeenCalledWith(drawn);
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const BeingDrawn: Story = {
  args: { postcard: beingDrawn },
  parameters: {
    docs: {
      description: {
        story:
          "A pilot reached Gdańsk for the first time and its art has been drawing for four minutes. There is nothing to replace yet, so Replace art is off and ⌘↵ does nothing.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Gdańsk");
    await expect(dialog.getAllByText("Being drawn")).toHaveLength(2);
    await expect(dialog.queryByRole("img", { name: /Postcard art/ })).toBeNull();
    await expect(figure(dialog, "Drawing for")).toHaveTextContent(/^\d+ min$/);
    await expect(figure(dialog, "Held by")).toHaveTextContent("1");
    await expect(dialog.queryByText("Drawn at")).toBeNull();
    await expect(dialog.getByRole("button", { name: "Replace art" })).toBeDisabled();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(args.onReplace).not.toHaveBeenCalled();
  },
};

export const Failed: Story = {
  args: { postcard: failed },
  parameters: {
    docs: {
      description: {
        story:
          "Łódź's art never arrived, so the drawing failed two hours ago and says why. Nobody holds the postcard yet. Replacing is a routine confirm, so ⌘↵ (Ctrl↵ off Apple devices) hands it over too.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Łódź");
    await expect(dialog.getByText("No art")).toBeInTheDocument();
    await expect(dialog.getByText("Failed")).toBeInTheDocument();
    await expect(figure(dialog, "Held by")).toHaveTextContent("0");
    await expect(figure(dialog, "Changed")).toHaveTextContent(/^\d+ h$/);
    await expect(dialog.getByText(/never delivered it to/)).toHaveTextContent(
      "The generator took the art but never delivered it to postcards/3f9c1e7a-5b28-4d64-9a0e-7c2b8d4f6e13.jpg",
    );

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(args.onReplace).toHaveBeenCalledWith(failed);
  },
};

export const ArtUnreachable: Story = {
  args: { postcard: unreachable },
  parameters: {
    docs: {
      description: {
        story:
          "The art is recorded as drawn, but the image can't be loaded, so the frame says the art is unreachable instead of showing a broken image.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Kraków");
    await expect(await dialog.findByText("Art unreachable")).toBeInTheDocument();
    await expect(dialog.queryByRole("img", { name: /Postcard art/ })).toBeNull();
    await expect(dialog.getByText("Ready")).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: "Replace art" })).toBeEnabled();
  },
};

export const Closing: Story = {
  parameters: {
    docs: {
      description: { story: "The footer's Close and Escape both close it without replacing anything." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Kraków");
    const [footerClose] = dialog
      .getAllByRole("button", { name: "Close" })
      .filter((button) => button.getAttribute("aria-keyshortcuts") === "Escape");

    await userEvent.click(footerClose);
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.onReplace).not.toHaveBeenCalled();
  },
};
