import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { PostcardViewer } from "~/features/postcard/components/Collection/PostcardViewer";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { copenhagenPostcard } from "../../fixtures/postcards";
import { dialogClosed, openedDialog } from "../../support/modal";

const copenhagen = copenhagenPostcard(true);

const meta = {
  title: "Collection/Postcards/Postcard",
  component: PostcardViewer,
  args: {
    postcard: copenhagen,
    number: 66,
    total: 167,
    browsable: true,
    origin: null,
    landing: () => null,
    onBrowse: fn(),
    close: fn(),
  },
  argTypes: {
    postcard: { control: false, description: "The postcard on show." },
    number: { description: "Its place in the collection, counting from the first postcard the pilot earned." },
    total: { description: "How many postcards exist." },
    browsable: { description: "Whether there are other postcards to step to with the arrows." },
    origin: { control: false, description: "The print it grows out of when it opens." },
    landing: { control: false, description: "Finds the print it folds back into when it closes." },
    onBrowse: { control: false, description: "Called with 1 for the next postcard and -1 for the previous one." },
    close: { control: false, description: "Called as soon as the pilot closes it; the fold back plays on a copy." },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from a print on the pilot's Postcards page, growing out of it, over a dark scrim. The art fills a paper card,
with the city, its country, the day it was awarded and its number in the collection beneath. Turn over shows the back
the envelope ceremony prints, postmark and all. The arrows, or the arrow keys, step through the postcards the page
shows. Close, Escape and a click beside the card fold it back into its print, or fade it where it stands when the
print is out of view.
`,
      },
    },
  },
} satisfies Meta<typeof PostcardViewer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const LookingAtAPostcard: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot opens the postcard Copenhagen sent them: the art, the day it was awarded and its number in the collection.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Copenhagen");

    await expect(dialog.getByRole("img", { name: "Postcard art for Copenhagen" })).toHaveAttribute(
      "src",
      copenhagen.imageUrl,
    );
    await expect(dialog.getByText(dateToIcaoDate(new Date(copenhagen.awardedAt)))).toBeInTheDocument();
    await expect(dialog.getByText("66")).toBeInTheDocument();
    await expect(dialog.getByText("167")).toBeInTheDocument();
  },
};

export const TurnedOver: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Turn over shows the back, greeting, stamp and postmark as the envelope ceremony printed it; Show the art turns it back.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Copenhagen");

    await userEvent.click(dialog.getByRole("button", { name: "Turn over" }));
    await expect(dialog.getByText("Greetings from")).toBeInTheDocument();
    await expect(dialog.getByText("MyPreflight · Postcard 66 of 167")).toBeInTheDocument();
    await expect(dialog.queryByRole("img", { name: "Postcard art for Copenhagen" })).toBeNull();

    await userEvent.click(dialog.getByRole("button", { name: "Show the art" }));
    await expect(dialog.getByRole("img", { name: "Postcard art for Copenhagen" })).toBeInTheDocument();
  },
};

export const Browsing: Story = {
  parameters: {
    docs: {
      description: { story: "The arrows beside the card and the arrow keys step to the next and previous postcard." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Copenhagen");

    await userEvent.click(dialog.getByRole("button", { name: "Next postcard" }));
    await userEvent.click(dialog.getByRole("button", { name: "Previous postcard" }));
    await userEvent.keyboard("{ArrowRight}{ArrowLeft}");

    await expect(args.onBrowse).toHaveBeenNthCalledWith(1, 1);
    await expect(args.onBrowse).toHaveBeenNthCalledWith(2, -1);
    await expect(args.onBrowse).toHaveBeenNthCalledWith(3, 1);
    await expect(args.onBrowse).toHaveBeenNthCalledWith(4, -1);
  },
};

export const OnlyOneShown: Story = {
  args: { browsable: false },
  parameters: {
    docs: {
      description: { story: "With no other postcard on the page there is nothing to step to, so the arrows are gone." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Copenhagen");

    await expect(dialog.queryByRole("button", { name: "Next postcard" })).toBeNull();
    await userEvent.keyboard("{ArrowRight}");
    await expect(args.onBrowse).not.toHaveBeenCalled();
  },
};

export const ArtUnreachable: Story = {
  args: { postcard: { ...copenhagen, imageUrl: "data:image/png;base64,bm90IGFuIGltYWdl" } },
  parameters: {
    docs: {
      description: {
        story:
          "The art didn't load, so the card keeps its shape and says the art is unreachable instead of showing a broken image.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Copenhagen");

    await waitFor(() => expect(dialog.getByText("Art unreachable")).toBeInTheDocument());
  },
};

export const Closing: Story = {
  parameters: {
    docs: {
      description: {
        story: "Tab keeps focus inside until it closes; the close button, Escape and a click beside the card close it.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const page = canvasElement.ownerDocument;
    const dialog = await openedDialog(canvasElement, "Copenhagen");

    for (let step = 0; step < 5; step += 1) {
      await userEvent.tab();
    }
    await expect(within(page.body).getByRole("dialog").contains(page.activeElement)).toBe(true);

    await userEvent.click(dialog.getByRole("button", { name: "Close" }));
    await expect(args.close).toHaveBeenCalledTimes(1);
  },
};

export const ClosingWithEscape: Story = {
  parameters: {
    docs: { description: { story: "Escape closes it at once; the fold back plays on a copy that nothing can reach." } },
  },
  play: async ({ canvasElement, args }) => {
    await openedDialog(canvasElement, "Copenhagen");

    await userEvent.keyboard("{Escape}");
    await expect(args.close).toHaveBeenCalledTimes(1);
  },
};

function ClosesInPlace(args: React.ComponentProps<typeof PostcardViewer>) {
  const [open, setOpen] = useState(true);

  return open ? <PostcardViewer {...args} close={() => setOpen(false)} /> : <p>Closed</p>;
}

export const ClosedInPlace: Story = {
  render: (args) => <ClosesInPlace {...args} />,
  parameters: {
    docs: {
      description: {
        story:
          "Once closed, the dialog leaves at once: the copy that fades out is hidden from assistive technology and takes no clicks, and it is gone once it has faded.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const page = canvasElement.ownerDocument;
    const dialog = await openedDialog(canvasElement, "Copenhagen");

    await userEvent.click(dialog.getByRole("button", { name: "Close" }));
    await dialogClosed(canvasElement);
    await expect(within(canvasElement).getByText("Closed")).toBeInTheDocument();
    await waitFor(() => {
      for (const animation of page.getAnimations()) {
        if (animation.effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY) {
          animation.finish();
        }
      }
      expect(page.querySelector(".postcard-viewer-ghost")).toBeNull();
    });
  },
};
