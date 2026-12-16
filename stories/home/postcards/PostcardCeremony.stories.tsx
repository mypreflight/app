import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { PostcardCeremony } from "~/features/postcard/components/Ceremony/PostcardCeremony";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { frankfurtPostcard, newYorkPostcard, philadelphiaPostcard } from "../../fixtures/pilot";
import { openedDialog, pressConfirmShortcut } from "../../support/modal";

const CONFETTI_LIFETIME_MS = 2200;

function confetti(canvasElement: HTMLElement) {
  return canvasElement.ownerDocument.body.querySelector(".confetti");
}

const meta = {
  title: "Home/Postcards/Postcard ceremony",
  component: PostcardCeremony,
  args: {
    postcards: [frankfurtPostcard, newYorkPostcard, philadelphiaPostcard],
    close: fn(),
    onPresented: fn(),
  },
  argTypes: {
    postcards: { control: false },
    close: { control: false },
    onPresented: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
The reveal for postcards a pilot has earned but not seen yet. It opens from Open it (or Open them) on the dashboard's
Postcards card, and on its own when the pilot opens their Postcards page with postcards waiting.

- **Burst.** Confetti bursts from the middle of the screen as it opens and clears after about two seconds; it doesn't
  run under reduced motion.
- **One at a time.** Each postcard fills the dialog, titled with its city, with the day it was awarded beneath. It is
  marked seen as it appears, so it stops waiting even if the pilot closes before the end.
- **Several.** Dots and a count show where the pilot is in the queue. Next, or ⌘↵, moves on; on the last one the
  button reads Done and closes.
- **Close or Escape** end it at any point. The postcards not shown yet stay waiting.
`,
      },
    },
  },
} satisfies Meta<typeof PostcardCeremony>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnePostcard: Story = {
  args: { postcards: [frankfurtPostcard] },
  parameters: {
    docs: {
      description: {
        story:
          "Frankfurt sent the pilot a postcard after their last flight. There's nothing to page through, so there's no count and the button reads Done.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Frankfurt");
    await expect(dialog.getByRole("img", { name: "Postcard art for Frankfurt" })).toBeInTheDocument();
    await expect(dialog.getByText(dateToIcaoDate(new Date(frankfurtPostcard.awardedAt)))).toBeInTheDocument();
    await expect(dialog.getByRole("status")).toHaveTextContent("Frankfurt, Germany");
    await expect(dialog.queryByText(/ of /)).toBeNull();
    await expect(args.onPresented).toHaveBeenCalledWith(frankfurtPostcard.id);

    await userEvent.click(dialog.getByRole("button", { name: /^Done/ }));
    await expect(args.close).toHaveBeenCalledTimes(1);
  },
};

export const ConfettiBurst: Story = {
  args: { postcards: [frankfurtPostcard] },
  parameters: {
    docs: {
      description: {
        story: "Confetti bursts as the ceremony opens and clears on its own after about two seconds.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await openedDialog(canvasElement, "Frankfurt");
    await expect(confetti(canvasElement)).not.toBeNull();

    await waitFor(() => expect(confetti(canvasElement)).toBeNull(), { timeout: CONFETTI_LIFETIME_MS + 1000 });
    await expect(within(canvasElement.ownerDocument.body).getByRole("dialog", { name: "Frankfurt" })).toBeVisible();
  },
};

export const PagingThroughSeveral: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Three cities are waiting after a rotation. The pilot pages through them with Next and ⌘↵, each marked seen as it appears, and Done on the last closes.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    let dialog = await openedDialog(canvasElement, "Frankfurt");
    await expect(dialog.getByRole("status")).toHaveTextContent("Frankfurt, Germany, 1 of 3");
    await expect(dialog.getByText("1 of 3")).toBeInTheDocument();
    await expect(args.onPresented).toHaveBeenCalledTimes(1);
    await expect(args.onPresented).toHaveBeenLastCalledWith(frankfurtPostcard.id);

    await userEvent.click(dialog.getByRole("button", { name: /^Next/ }));

    dialog = await openedDialog(canvasElement, "New York");
    await expect(dialog.getByRole("img", { name: "Postcard art for New York" })).toBeInTheDocument();
    await expect(dialog.getByRole("status")).toHaveTextContent("New York, United States of America, 2 of 3");
    await expect(args.onPresented).toHaveBeenLastCalledWith(newYorkPostcard.id);

    await pressConfirmShortcut(canvasElement);

    dialog = await openedDialog(canvasElement, "Philadelphia");
    await expect(dialog.getByRole("status")).toHaveTextContent("Philadelphia, United States of America, 3 of 3");
    await expect(dialog.queryByRole("button", { name: /^Next/ })).toBeNull();
    await expect(args.onPresented).toHaveBeenLastCalledWith(philadelphiaPostcard.id);
    await expect(args.close).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: /^Done/ }));

    await expect(args.close).toHaveBeenCalledTimes(1);
    await expect(args.onPresented).toHaveBeenCalledTimes(3);
  },
};

export const ClosingEarly: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot closes after the first postcard. Close in the footer, the header's close button and Escape all end it, and only Frankfurt was marked seen, so the other two stay waiting.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Frankfurt");
    for (const closeButton of dialog.getAllByRole("button", { name: "Close" })) {
      await userEvent.click(closeButton);
    }
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(3);
    await expect(args.onPresented).toHaveBeenCalledTimes(1);
    await expect(args.onPresented).toHaveBeenCalledWith(frankfurtPostcard.id);
  },
};

export const NothingWaiting: Story = {
  args: { postcards: [] },
  parameters: {
    docs: {
      description: {
        story: "With no postcard in the queue the ceremony shows nothing at all: no dialog and no confetti.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const body = within(canvasElement.ownerDocument.body);

    await expect(body.queryByRole("dialog")).toBeNull();
    await expect(confetti(canvasElement)).toBeNull();
    await expect(args.onPresented).not.toHaveBeenCalled();
  },
};
