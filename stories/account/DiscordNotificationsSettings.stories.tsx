import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { DiscordIntegrationModal } from "~/features/auth/components/DiscordIntegrationModal";
import type { DiscordMessages } from "~/features/auth/hooks/useDiscordMessages";
import type { DiscordIdentity } from "~/features/user";
import { openedDialog } from "../support/modal";

const TITLE = "Discord notifications settings";

const rickOnDiscord: DiscordIdentity = {
  linked: true,
  userId: "1093846527310459012",
  username: "rickdoe_flies",
  globalName: "Rick Doe",
  avatarUrl: null,
};

function messages(overrides: Partial<DiscordMessages> = {}): DiscordMessages {
  return {
    settings: {
      briefingsEnabled: true,
      preliminaryLoadsheetEnabled: true,
      finalLoadsheetEnabled: false,
      delayUpdatesEnabled: true,
    },
    pending: false,
    failure: null,
    change: fn(),
    ...overrides,
  };
}

const meta = {
  title: "Account/Discord notifications settings",
  component: DiscordIntegrationModal,
  args: {
    identity: rickOnDiscord,
    membership: "member",
    messages: messages(),
    inviteUrl: "https://discord.gg/mypreflight",
    close: fn(),
    onDisconnect: fn(),
  },
  argTypes: {
    identity: { control: false },
    messages: { control: false },
    close: { control: false },
    onDisconnect: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Manage integration in the Discord row of the account page, for pilots whose account is connected to Discord.
It names the Discord account, says whether it is in the MyPreflight server, which a direct message needs, and holds
the switches for each direct message, each saved as it is flipped and each expandable to show the message.

It changes nothing on its own, so it has no confirm: Escape or the close button closes it. Disconnect opens a separate
dialog that asks for the password.
`,
      },
    },
  },
} satisfies Meta<typeof DiscordIntegrationModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InTheServer: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Rick's Discord account is in the MyPreflight server, so his messages arrive. He gets every message except the final loadsheet.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await expect(dialog.getByText("Rick Doe")).toBeInTheDocument();
    await expect(dialog.getByText("rickdoe_flies")).toBeInTheDocument();
    await expect(dialog.getByText("In the MyPreflight server")).toBeInTheDocument();
    await expect(dialog.queryByRole("link", { name: "Join" })).toBeNull();
    await expect(dialog.getByRole("switch", { name: "Flight briefing" })).toBeChecked();
    await expect(dialog.getByRole("switch", { name: "Final loadsheet" })).not.toBeChecked();
    await expect(dialog.queryByRole("button", { name: /Cancel|Save/ })).toBeNull();
  },
};

export const NotInTheServer: Story = {
  args: { membership: "not_member" },
  parameters: {
    docs: {
      description: {
        story:
          "Rick left the MyPreflight server, so his direct messages can't be delivered. The dialog says so, with a link to join again.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await expect(dialog.getByText("Not in the MyPreflight server")).toBeInTheDocument();
    await expect(dialog.getByRole("link", { name: "Join" })).toHaveAttribute("href", "https://discord.gg/mypreflight");
  },
};

export const NotInTheServerWithoutInvite: Story = {
  args: { membership: "not_member", inviteUrl: null },
  parameters: {
    docs: {
      description: {
        story: "The app has no invitation to offer, so the dialog says Rick is not in the server without a Join link.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await expect(dialog.getByText("Not in the MyPreflight server")).toBeInTheDocument();
    await expect(dialog.queryByRole("link", { name: "Join" })).toBeNull();
  },
};

export const CheckingTheServer: Story = {
  args: { membership: "checking" },
  parameters: {
    docs: {
      description: { story: "The API hasn't said yet whether Rick is in the server." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await expect(dialog.getByText("Checking the MyPreflight server…")).toBeInTheDocument();
  },
};

export const MembershipUnknown: Story = {
  args: { membership: "unknown" },
  parameters: {
    docs: {
      description: {
        story: "The API couldn't tell whether Rick is in the server, so the dialog says nothing about it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await expect(dialog.getByText("Rick Doe")).toBeInTheDocument();
    await expect(dialog.queryByText(/MyPreflight server/)).toBeNull();
  },
};

export const UsernameOnly: Story = {
  args: { identity: { ...rickOnDiscord, globalName: null } },
  parameters: {
    docs: {
      description: {
        story: "Rick set no display name on Discord, so the dialog names the account by its username, once.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await expect(dialog.getAllByText("rickdoe_flies")).toHaveLength(1);
  },
};

export const ChangingAMessage: Story = {
  parameters: {
    docs: {
      description: {
        story: "Rick turns the final loadsheet on, and the choice is saved straight away.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await userEvent.click(dialog.getByRole("switch", { name: "Final loadsheet" }));

    await expect(args.messages.change).toHaveBeenCalledWith(["finalLoadsheetEnabled"], true);
  },
};

export const PreviewingAMessage: Story = {
  parameters: {
    docs: {
      description: { story: "Expanding delay updates shows the messages Rick gets about a departure delay." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await userEvent.click(dialog.getByRole("button", { name: "Show the Delay updates message" }));

    await expect(dialog.getByRole("button", { name: "Hide the Delay updates message" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  },
};

export const ChoiceNotSaved: Story = {
  args: { messages: messages({ failure: "Can’t reach MyPreflight. Check your connection and try again." }) },
  parameters: {
    docs: {
      description: {
        story: "The last choice never reached MyPreflight, so its switch is back where it was and the dialog says so.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await expect(dialog.getByRole("alert")).toHaveTextContent(
      "Can’t reach MyPreflight. Check your connection and try again.",
    );
  },
};

export const SavingAChoice: Story = {
  args: { messages: messages({ pending: true }) },
  parameters: {
    docs: {
      description: { story: "A choice is being saved, so no switch can be flipped until it is." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    for (const label of ["Flight briefing", "Preliminary loadsheet", "Final loadsheet", "Delay updates"]) {
      await expect(dialog.getByRole("switch", { name: label })).toBeDisabled();
    }
  },
};

export const Disconnecting: Story = {
  parameters: {
    docs: {
      description: {
        story: "Disconnect hands over to the dialog that asks for the password; this one doesn't close on its own.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await userEvent.click(dialog.getByRole("button", { name: "Disconnect" }));

    await expect(args.onDisconnect).toHaveBeenCalledTimes(1);
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Closing: Story = {
  parameters: {
    docs: {
      description: {
        story: "Escape and the close button both close it; ⌘↵ does nothing, because there is nothing to confirm.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.close).not.toHaveBeenCalled();

    await userEvent.keyboard("{Escape}");
    await userEvent.click(dialog.getByRole("button", { name: "Close" }));

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.onDisconnect).not.toHaveBeenCalled();
  },
};
