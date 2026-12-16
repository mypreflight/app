import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { PostcardModal } from "~/features/postcard/components/Collection/PostcardModal";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { bostonPostcard } from "../../fixtures/pilot";
import { openedDialog, pressConfirmShortcut } from "../../support/modal";

const meta = {
  title: "Collection/Postcards/Postcard",
  component: PostcardModal,
  args: {
    postcard: bostonPostcard,
    close: fn(),
  },
  argTypes: {
    postcard: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from a postcard on the pilot's Postcards page, once its ceremony is over. It shows the art large, titled with the city, and the day it was awarded. It only looks: Close, Done, Escape and ⌘↵ all close it.",
      },
    },
  },
} satisfies Meta<typeof PostcardModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const LookingAtAPostcard: Story = {
  parameters: {
    docs: {
      description: {
        story: "The pilot opens the postcard Boston sent them, with the day it was awarded beneath the art.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Boston");
    await expect(dialog.getByRole("img", { name: "Postcard art for Boston" })).toHaveAttribute(
      "src",
      bostonPostcard.imageUrl,
    );
    await expect(dialog.getByText("Awarded")).toBeInTheDocument();
    await expect(dialog.getByText(dateToIcaoDate(new Date(bostonPostcard.awardedAt)))).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: /^Done/ }));
    await expect(args.close).toHaveBeenCalledTimes(1);
  },
};

export const ArtUnreachable: Story = {
  args: { postcard: { ...bostonPostcard, imageUrl: "data:image/png;base64,bm90IGFuIGltYWdl" } },
  parameters: {
    docs: {
      description: {
        story:
          "The art didn't load, so the frame keeps its shape and says the art is unreachable instead of showing a broken image.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Boston");

    await waitFor(() => expect(dialog.getByText("Art unreachable")).toBeInTheDocument());
    await expect(dialog.queryByRole("img", { name: "Postcard art for Boston" })).toBeNull();
  },
};

export const Closing: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Close in the footer, the close button in the header and Escape all close it, and so does ⌘↵, because Done is a routine confirm that also closes.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Boston");
    for (const closeButton of dialog.getAllByRole("button", { name: "Close" })) {
      await userEvent.click(closeButton);
    }
    await userEvent.keyboard("{Escape}");
    await pressConfirmShortcut(canvasElement);

    await expect(args.close).toHaveBeenCalledTimes(4);
  },
};
