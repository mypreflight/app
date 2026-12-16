import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { Continent } from "~/features/airport/model/airport.model";
import { RedrawPostcardModal } from "~/features/postcard/components/RedrawPostcardModal";
import { type PlacedPostcard, PostcardStatus, type RedrawOutcome } from "~/features/postcard/model/postcard.model";
import { withApi } from "../../support/api";
import { openedDialog } from "../../support/modal";

const krakow: PlacedPostcard = {
  id: "0b6f4c2e-9a1d-4f58-8e37-5c2d1a9b7f40",
  city: { id: "7e1c5a9d-3b42-4f86-a0d7-2c9e6b1f4a58", name: "Kraków" },
  country: { code: "PL", name: "Poland" },
  continent: Continent.Europe,
  imageUrl: "https://files.mypreflight.io/postcards/8d4e2a6c-1f37-4b95-a0c8-3e7d9b2f5a14.jpg",
  width: 1152,
  height: 1536,
  status: PostcardStatus.Ready,
  statusChangedAt: "2026-12-11T08:20:00.000Z",
  failureReason: null,
  heldBy: 12,
};

const gdansk: PlacedPostcard = {
  ...krakow,
  id: "5d2a8e6f-1c47-4b93-9f05-8a3e7c2d1b69",
  city: { id: "c4f9a2b7-6e13-4d58-b2a0-9f7e1d3c5a86", name: "Gdańsk" },
  heldBy: 1,
};

const lodz: PlacedPostcard = {
  ...krakow,
  id: "9e3b7d1f-4a26-4c85-8d19-6f2b5e8a3c07",
  city: { id: "2a8d6f4c-9b15-4e73-a6c2-1d9f3b7e5a40", name: "Łódź" },
  imageUrl: null,
  width: null,
  height: null,
  status: PostcardStatus.Failed,
  failureReason:
    "The generator took the art but never delivered it to postcards/3f9c1e7a-5b28-4d64-9a0e-7c2b8d4f6e13.jpg",
  heldBy: 0,
};

const replaced = fn(async (): Promise<RedrawOutcome> => "replaced");
const alreadyDrawing = fn(async (): Promise<RedrawOutcome> => "already-drawing");
const unanswered = fn(() => new Promise<RedrawOutcome>(() => {}));
const unavailable = fn(async (): Promise<RedrawOutcome> => {
  throw { statusCode: 502, error: "Bad Gateway", message: "The postcard generator is unavailable." };
});

const meta = {
  title: "Operations/Postcards/Replace art",
  component: RedrawPostcardModal,
  decorators: [withApi({ postcardService: { redraw: replaced } })],
  args: {
    postcard: krakow,
    close: fn(),
    onReplaced: fn(),
  },
  argTypes: {
    postcard: { control: false },
    close: { control: false },
    onReplaced: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Replace art on a postcard of the Postcards page, or in its large art, for Operations, unless the art is still being drawn. It says how many pilots hold the postcard and that replacing the art replaces theirs without showing them the reveal again. Confirming asks the API to draw the city again, from the city, country and continent it already knows, and sends nothing else; the dialog then closes and the page reloads the postcards.",
      },
    },
  },
} satisfies Meta<typeof RedrawPostcardModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ReplacingHeldArt: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Twelve pilots hold Kraków. Operations replace its art, the API starts the new drawing, and the dialog closes.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Replace art for Kraków");
    await expect(dialog.getByText(/pilots hold this postcard/)).toHaveTextContent(
      "12 pilots hold this postcard. Replacing the art replaces what they already have, and they will not be shown a reveal again.",
    );
    await expect(
      dialog.getByText(
        "The city, its country and its continent are drawn as the system already knows them. Nothing else is asked for.",
      ),
    ).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: "Replace art" }));

    await waitFor(() => expect(args.close).toHaveBeenCalled());
    await expect(replaced).toHaveBeenCalledWith(krakow.id);
    await expect(args.onReplaced).toHaveBeenCalled();
  },
};

export const FailedArtNobodyHolds: Story = {
  args: { postcard: lodz },
  parameters: {
    docs: {
      description: {
        story:
          "Łódź's last drawing failed and no pilot holds the postcard yet, so there is nobody's art to replace. Replacing is a routine confirm, so it also takes ⌘↵ (Ctrl↵ off Apple devices).",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Replace art for Łódź");
    await expect(dialog.getByText(/No pilot holds this postcard yet\./)).toHaveTextContent(
      /^No pilot holds this postcard yet\.$/,
    );

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() => expect(args.close).toHaveBeenCalled());
    await expect(replaced).toHaveBeenCalledWith(lodz.id);
  },
};

export const AlreadyBeingDrawn: Story = {
  args: { postcard: gdansk },
  decorators: [withApi({ postcardService: { redraw: alreadyDrawing } })],
  parameters: {
    docs: {
      description: {
        story:
          "One pilot holds Gdańsk. Since the page loaded, its art started drawing again, so the API answers that it already is. Nothing more is started, and the dialog closes and the page reloads all the same.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Replace art for Gdańsk");
    await expect(dialog.getByText(/pilot holds this postcard/)).toHaveTextContent(
      "1 pilot holds this postcard. Replacing the art replaces what they already have, and they will not be shown a reveal again.",
    );

    await userEvent.click(dialog.getByRole("button", { name: "Replace art" }));

    await waitFor(() => expect(args.close).toHaveBeenCalled());
    await expect(alreadyDrawing).toHaveBeenCalledWith(gdansk.id);
    await expect(args.onReplaced).toHaveBeenCalled();
  },
};

export const Requesting: Story = {
  decorators: [withApi({ postcardService: { redraw: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered yet, so the confirm reads Requesting… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Replace art for Kraków");
    await userEvent.click(dialog.getByRole("button", { name: "Replace art" }));

    await waitFor(() => expect(dialog.getByRole("button", { name: "Requesting…" })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(krakow.id);
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const GeneratorUnavailable: Story = {
  decorators: [withApi({ postcardService: { redraw: unavailable } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API couldn't reach the postcard generator. The page says the art couldn't be replaced, and the dialog stays open to try again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Replace art for Kraków");
    await userEvent.click(dialog.getByRole("button", { name: "Replace art" }));

    await waitFor(() => expect(unavailable).toHaveBeenCalledWith(krakow.id));
    await waitFor(() => expect(dialog.getByRole("button", { name: "Replace art" })).toBeEnabled());
    await expect(args.close).not.toHaveBeenCalled();
    await expect(args.onReplaced).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: {
      description: { story: "Operations keep the art: Cancel and Escape both close it without asking for a drawing." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Replace art for Kraków");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(replaced).not.toHaveBeenCalled();
    await expect(args.onReplaced).not.toHaveBeenCalled();
  },
};
