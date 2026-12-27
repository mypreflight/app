import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { MapsSignInCard } from "~/features/auth/components/MapsSignInCard";
import { atWidth, CARD_WIDTHS } from "../support/frames";

const AUTH_CARD = 448;

const meta = {
  title: "Sign-in/MyPreflight Maps sign-in",
  component: MapsSignInCard,
  decorators: [atWidth(AUTH_CARD)],
  args: {
    state: { status: "continuing" },
    onRetry: fn(),
  },
  argTypes: {
    state: { control: "object" },
  },
  parameters: {
    docs: {
      description: {
        component: `
The page at \`/sign-in/maps\`, where MyPreflight Maps sends a visitor to sign in. Someone signed in to the app only
passes through it; anyone else signs in first, in any of the usual ways, and comes back here. It asks the API for a
single-use code and returns to Maps, at the address the API names.
`,
      },
    },
  },
} satisfies Meta<typeof MapsSignInCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Continuing: Story = {
  parameters: {
    docs: {
      description: {
        story: "What is seen for a moment on the way back to the map.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Taking you back to the map…")).toBeVisible();
  },
};

export const Incomplete: Story = {
  args: {
    state: { status: "incomplete" },
  },
  parameters: {
    docs: {
      description: {
        story: "Opened without what Maps sends along, so there is no sign-in to finish.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("button")).toBeNull();
  },
};

export const Failed: Story = {
  args: {
    state: {
      status: "failed",
      message: "Couldn’t sign you in to MyPreflight Maps right now. Try again in a moment.",
    },
  },
  parameters: {
    docs: {
      description: {
        story: "The API didn't give a code. Trying again keeps the same sign-in.",
      },
    },
  },
  play: async ({ args, canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Try again" }));

    await expect(args.onRetry).toHaveBeenCalled();
  },
};

export const OnPhone: Story = {
  decorators: [atWidth(CARD_WIDTHS.phone)],
  parameters: {
    docs: {
      description: {
        story: "The same card on a phone.",
      },
    },
  },
};
