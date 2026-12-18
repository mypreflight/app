import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { EnvelopeCeremony } from "~/features/postcard/components/Ceremony/EnvelopeCeremony";
import { capeTownPostcard, copenhagenPostcard } from "../../fixtures/postcards";
import { openedDialog } from "../../support/modal";

const REVEAL_TIMEOUT_MS = 4000;
const CONFETTI_LIFETIME_MS = 2200;

function confetti(canvasElement: HTMLElement) {
  return canvasElement.ownerDocument.body.querySelector(".confetti");
}

function finishMotion(page: Document) {
  for (const animation of page.getAnimations()) {
    if (animation.effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY) {
      animation.finish();
    }
  }
}

async function revealed(canvasElement: HTMLElement, city: string) {
  const dialog = await openedDialog(canvasElement, city);

  await waitFor(
    () => {
      finishMotion(canvasElement.ownerDocument);
      expect(dialog.getByRole("button", { name: /^Add/ })).toBeEnabled();
    },
    { timeout: REVEAL_TIMEOUT_MS },
  );

  return dialog;
}

async function settled(canvasElement: HTMLElement, check: () => void) {
  await waitFor(
    () => {
      finishMotion(canvasElement.ownerDocument);
      check();
    },
    { timeout: REVEAL_TIMEOUT_MS },
  );
}

const meta = {
  title: "Home/Postcards/Envelope ceremony",
  component: EnvelopeCeremony,
  args: {
    postcards: [capeTownPostcard(false)],
    collection: [capeTownPostcard(false), copenhagenPostcard(true)],
    total: 1284,
    close: fn(),
    onPresented: fn(),
  },
  argTypes: {
    postcards: {
      control: false,
      description: "The postcards to open, oldest first; each opens from its own envelope.",
    },
    collection: { control: false, description: "The pilot's whole collection, newest first, which numbers each card." },
    total: { description: "How many cities have a postcard." },
    origin: { control: false, description: "The envelope on the card, which the stage grows from." },
    landing: { control: false, description: "The front of the stack, which the last card flies into." },
    close: { description: "Called once the last card is in, or when the pilot closes the ceremony." },
    onPresented: { description: "Called with each postcard as it is shown, which marks it seen." },
  },
  parameters: {
    layout: "fullscreen",
    docs: {
      story: { inline: false, height: "720px" },
      description: {
        component: `
Opens a new postcard. The envelope grows out of the dashboard card, the seal pops and the flap folds back,
the card slides out and settles, the postmark strikes with the city and the date, then the card turns over to its art
with a burst of confetti behind it. **Add to collection** flies the card into the front of the stack.
Several waiting postcards open one after another. With reduced motion every step is a short fade.
Escape or the close button ends it at once; focus stays inside until then and returns to the envelope afterwards.
`,
      },
    },
  },
} satisfies Meta<typeof EnvelopeCeremony>;

export default meta;

type Story = StoryObj<typeof meta>;

export const OnePostcard: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Cape Town sent the pilot a postcard after their last flight. There's nothing to page through, so there's no count and the button reads Add to collection.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await revealed(canvasElement, "Cape Town");
    await expect(dialog.getByRole("img", { name: "Postcard art for Cape Town" })).toBeInTheDocument();
    await expect(dialog.getByRole("status")).toHaveTextContent("New postcard from Cape Town, South Africa");
    await expect(dialog.getByRole("status")).not.toHaveTextContent(" of ");
    await expect(dialog.getByText("2", { selector: "span" })).toBeInTheDocument();
    await expect(args.onPresented).toHaveBeenCalledWith(capeTownPostcard(false).id);

    await userEvent.click(dialog.getByRole("button", { name: /^Add to collection/ }));
    await settled(canvasElement, () => expect(args.close).toHaveBeenCalledTimes(1));
  },
};

export const ConfettiBurst: Story = {
  parameters: {
    docs: {
      description: {
        story: "Confetti bursts behind the card as it turns over and clears on its own after about two seconds.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await revealed(canvasElement, "Cape Town");
    await waitFor(() => expect(confetti(canvasElement)).not.toBeNull());

    await waitFor(() => expect(confetti(canvasElement)).toBeNull(), { timeout: CONFETTI_LIFETIME_MS + 1000 });
    await expect(within(canvasElement.ownerDocument.body).getByRole("dialog", { name: "Cape Town" })).toBeVisible();
  },
};

export const SeveralPostcards: Story = {
  args: {
    postcards: [copenhagenPostcard(false), capeTownPostcard(false)],
    collection: [capeTownPostcard(false), copenhagenPostcard(false)],
  },
  parameters: {
    docs: {
      description: {
        story:
          "Two cities are waiting after a rotation. Add and open the next flies the first card away and opens the second from a new envelope; ⌘↵ adds the last, and each is marked seen as it appears. Copenhagen has been landed at three times, but the ceremony strikes only the postmark that earned it.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    let dialog = await revealed(canvasElement, "Copenhagen");
    await expect(dialog.getByRole("status")).toHaveTextContent("New postcard from Copenhagen, Denmark, 1 of 2");
    await expect(dialog.getByText("New postcard · 1 of 2")).toBeInTheDocument();
    await expect(args.onPresented).toHaveBeenCalledTimes(1);
    await expect(args.onPresented).toHaveBeenLastCalledWith(copenhagenPostcard(false).id);

    const laterLandings = canvasElement.ownerDocument.querySelectorAll(
      ".postcard-ceremony__card .postcard-back__landing-postmark",
    );
    await expect(laterLandings).toHaveLength(2);
    for (const stamp of laterLandings) {
      await expect(stamp).not.toBeVisible();
    }

    await userEvent.click(dialog.getByRole("button", { name: /^Add and open the next/ }));

    dialog = await revealed(canvasElement, "Cape Town");
    await expect(dialog.getByRole("img", { name: "Postcard art for Cape Town" })).toBeInTheDocument();
    await expect(dialog.getByRole("status")).toHaveTextContent("New postcard from Cape Town, South Africa, 2 of 2");
    await waitFor(() => expect(dialog.getByRole("button", { name: /^Add to collection/ })).toHaveFocus());
    await expect(args.onPresented).toHaveBeenLastCalledWith(capeTownPostcard(false).id);
    await expect(args.close).not.toHaveBeenCalled();

    within(canvasElement.ownerDocument.body).getByRole("dialog").focus();
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await settled(canvasElement, () => expect(args.close).toHaveBeenCalledTimes(1));
    await expect(args.onPresented).toHaveBeenCalledTimes(2);
  },
};

export const ClosingEarly: Story = {
  args: {
    postcards: [copenhagenPostcard(false), capeTownPostcard(false)],
    collection: [capeTownPostcard(false), copenhagenPostcard(false)],
  },
  parameters: {
    docs: {
      description: {
        story:
          "The pilot closes on the first postcard. The close button and Escape both end it, and only Copenhagen was marked seen, so Cape Town stays waiting.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Copenhagen");
    await userEvent.click(dialog.getByRole("button", { name: "Close" }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.onPresented).toHaveBeenCalledTimes(1);
    await expect(args.onPresented).toHaveBeenCalledWith(copenhagenPostcard(false).id);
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
