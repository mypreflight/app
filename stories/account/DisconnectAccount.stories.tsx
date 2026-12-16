import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { DisconnectAccountModal } from "~/features/auth/components/DisconnectAccountModal";
import { openedDialog } from "../support/modal";

const discordConsequences = [
  "Signing in with Discord will stop working.",
  "Flight messages will no longer arrive as Discord direct messages.",
  "You will stay a member of the MyPreflight Discord server.",
];

const googleConsequences = ["Signing in with Google will stop working."];

const PASSWORD = "P@$$w0rd-cabin";

function refusal(statusCode: number, error: string, message: string) {
  return fn(() => Promise.reject({ statusCode, error, message }));
}

const meta = {
  title: "Account/Disconnect account",
  component: DisconnectAccountModal,
  args: {
    provider: "Discord",
    consequences: discordConsequences,
    disconnect: fn(async () => {}),
    close: fn(),
    onDisconnected: fn(),
    onBlocked: fn(),
    onAbsent: fn(),
  },
  argTypes: {
    consequences: { control: false },
    disconnect: { control: false },
    close: { control: false },
    onDisconnected: { control: false },
    onBlocked: { control: false },
    onAbsent: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens on the account page to disconnect a Google or Discord account: from Disconnect in the Google row, for every role,
and from Disconnect in Discord notifications settings, for pilots. It lists what stops working and asks for the current
password, because the API won't unlink without it. The confirm is red and never takes ⌘↵.

- **Wrong password.** Said under the field; the dialog stays open.
- **No password set.** An account that only signs in with that provider would be left with no way in, so the dialog
  closes and the account row says to set a password first.
- **Already disconnected.** The account was unlinked elsewhere, so the dialog closes and the row forgets it.
- **Anything else.** Said in the dialog, which stays open for another try.
`,
      },
    },
  },
} satisfies Meta<typeof DisconnectAccountModal>;

export default meta;

type Story = StoryObj<typeof meta>;

async function submitPassword(dialog: Awaited<ReturnType<typeof openedDialog>>, provider: string) {
  await userEvent.type(dialog.getByLabelText(/Current password/), PASSWORD);
  await userEvent.click(dialog.getByRole("button", { name: `Disconnect ${provider}` }));
}

export const DisconnectingDiscord: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A pilot disconnects Discord. The dialog says sign-in and direct messages stop but they stay in the server, then unlinks with their password.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Disconnect Discord");
    for (const consequence of discordConsequences) {
      await expect(dialog.getByText(consequence)).toBeInTheDocument();
    }

    await userEvent.type(dialog.getByLabelText(/Current password/), PASSWORD);
    await userEvent.click(dialog.getByText(discordConsequences[0]));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.disconnect).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Disconnect Discord" }));

    await waitFor(() => expect(args.disconnect).toHaveBeenCalledWith(PASSWORD));
    await waitFor(() => expect(args.onDisconnected).toHaveBeenCalled());
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const DisconnectingGoogle: Story = {
  args: { provider: "Google", consequences: googleConsequences },
  parameters: {
    docs: {
      description: { story: "The same dialog for Google, where only signing in with Google stops." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Disconnect Google");
    await expect(dialog.getByText("Signing in with Google will stop working.")).toBeInTheDocument();

    await submitPassword(dialog, "Google");

    await waitFor(() => expect(args.disconnect).toHaveBeenCalledWith(PASSWORD));
    await waitFor(() => expect(args.onDisconnected).toHaveBeenCalled());
  },
};

export const PasswordRequired: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Disconnect was pressed with no password, so the form asks for it, puts the cursor back in the field and sends nothing.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Disconnect Discord");
    await userEvent.click(dialog.getByRole("button", { name: "Disconnect Discord" }));

    await waitFor(() => expect(dialog.getByLabelText(/Current password/)).toHaveFocus());
    await waitFor(() => expect(dialog.getByText("Enter your current password")).toBeVisible());
    await expect(args.disconnect).not.toHaveBeenCalled();
  },
};

export const WrongPassword: Story = {
  args: { disconnect: refusal(401, "Unauthorized", "Credentials are incorrect.") },
  parameters: {
    docs: {
      description: {
        story: "The API refused the password, so the dialog says so under the field and stays open.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Disconnect Discord");
    await submitPassword(dialog, "Discord");

    await waitFor(() => expect(dialog.getByText("That is not your current password.")).toBeVisible());
    await expect(args.onDisconnected).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const NoPasswordSet: Story = {
  args: {
    disconnect: refusal(
      409,
      "Conflict",
      "Set a password before unlinking your Discord account, otherwise you would not be able to sign in.",
    ),
  },
  parameters: {
    docs: {
      description: {
        story:
          "The account only signs in with Discord, so unlinking it would lock the pilot out. The dialog hands the reason to the account row and closes.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Disconnect Discord");
    await submitPassword(dialog, "Discord");

    await waitFor(() =>
      expect(args.onBlocked).toHaveBeenCalledWith(
        "Set a password before disconnecting Discord, otherwise you would be left with no way to sign in.",
      ),
    );
    await expect(args.onDisconnected).not.toHaveBeenCalled();
  },
};

export const NoPasswordSetForGoogle: Story = {
  args: {
    provider: "Google",
    consequences: googleConsequences,
    disconnect: refusal(
      409,
      "Conflict",
      "Set a password before unlinking your Google account, otherwise you would not be able to sign in.",
    ),
  },
  parameters: {
    docs: {
      description: {
        story: "The same refusal for an account that only signs in with Google, matched by the Google wording.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Disconnect Google");
    await submitPassword(dialog, "Google");

    await waitFor(() =>
      expect(args.onBlocked).toHaveBeenCalledWith(
        "Set a password before disconnecting Google, otherwise you would be left with no way to sign in.",
      ),
    );
  },
};

export const AlreadyDisconnected: Story = {
  args: { disconnect: refusal(409, "Conflict", "User has no linked Discord account.") },
  parameters: {
    docs: {
      description: {
        story:
          "Discord was already unlinked, in another tab or device, so the dialog treats it as done and the row forgets the account.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Disconnect Discord");
    await submitPassword(dialog, "Discord");

    await waitFor(() => expect(args.onAbsent).toHaveBeenCalled());
    await expect(args.onDisconnected).not.toHaveBeenCalled();
    await expect(args.onBlocked).not.toHaveBeenCalled();
  },
};

export const AlreadyDisconnectedFromGoogle: Story = {
  args: {
    provider: "Google",
    consequences: googleConsequences,
    disconnect: refusal(409, "Conflict", "User has no linked Google account."),
  },
  parameters: {
    docs: {
      description: { story: "Google was already unlinked elsewhere, matched by the Google wording." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Disconnect Google");
    await submitPassword(dialog, "Google");

    await waitFor(() => expect(args.onAbsent).toHaveBeenCalled());
  },
};

export const ServerFailure: Story = {
  args: { disconnect: refusal(500, "Internal Server Error", "Internal server error") },
  parameters: {
    docs: {
      description: { story: "The API failed on its side, so the dialog says to try again in a moment and stays open." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Disconnect Discord");
    await submitPassword(dialog, "Discord");

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Couldn’t disconnect your Discord account right now. Try again in a moment.",
    );
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Rejected: Story = {
  args: { disconnect: refusal(400, "Bad Request", "Bad Request") },
  parameters: {
    docs: {
      description: { story: "The API refused the request for a reason the app doesn't recognise." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Disconnect Discord");
    await submitPassword(dialog, "Discord");

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Your Discord account couldn’t be disconnected. Try again.",
    );
  },
};

export const MyPreflightUnreachable: Story = {
  args: { disconnect: fn(() => Promise.reject(new TypeError("Failed to fetch"))) },
  parameters: {
    docs: {
      description: { story: "The request never reached MyPreflight, so the dialog asks to check the connection." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Disconnect Discord");
    await submitPassword(dialog, "Discord");

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Can’t reach MyPreflight. Check your connection and try again.",
    );
  },
};

export const Disconnecting: Story = {
  args: { disconnect: fn(() => new Promise<never>(() => {})) },
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered yet, so the confirm reads Disconnecting…, the password can't be edited and neither button can be pressed.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Disconnect Discord");
    await submitPassword(dialog, "Discord");

    await waitFor(() => expect(dialog.getByRole("button", { name: /Disconnecting/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(dialog.getByLabelText(/Current password/)).toBeDisabled();
    await expect(args.disconnect).toHaveBeenCalledWith(PASSWORD);
  },
};

export const KeepingTheAccount: Story = {
  parameters: {
    docs: {
      description: { story: "Cancel and Escape both close it and the account stays connected." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Disconnect Discord");
    await userEvent.type(dialog.getByLabelText(/Current password/), PASSWORD);
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.disconnect).not.toHaveBeenCalled();
  },
};
