import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { UseAuth } from "~/app-state/useAuth";
import type { SimbriefAccount } from "~/features/user";
import { ChangeSimbriefIdModal } from "~/features/user/components/ChangeSimbriefIdModal";
import type { User } from "~/features/user/model/user.model";
import { pilotSession, rickDoe } from "../../fixtures/pilot";
import { withApi } from "../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../support/modal";

type SimbriefIdArgs = {
  current: string | null;
  close: () => void;
  onSaved: (simbriefUserId: string | null) => void;
  refreshUser: () => Promise<void>;
};

const PILOT_ID = "123456";
const VERIFIED = "SimBrief account verified, this is your recent flight plan.";

const latestPlan: SimbriefAccount = {
  simbriefUserId: PILOT_ID,
  latestFlight: {
    callsign: "DLH80",
    origin: { icaoCode: "EDDF", iataCode: "FRA", city: "Frankfurt", name: "FRANKFURT/MAIN" },
    destination: { icaoCode: "KJFK", iataCode: "JFK", city: "New York", name: "NEW YORK JFK" },
    scheduledOffBlockTime: "2026-01-05T09:00:00.000Z",
    scheduledOnBlockTime: "2026-01-05T17:25:00.000Z",
    aircraft: { registration: "D-AIMC", type: "A339", name: "A330-900", seats: null },
    passengers: 348,
    generatedAt: "2026-01-05T06:12:00.000Z",
  },
};

const verified = fn(async (simbriefUserId: string): Promise<SimbriefAccount> => ({ ...latestPlan, simbriefUserId }));
const saved = fn(async () => ({}) as User);
const unanswered = fn((): Promise<never> => new Promise<never>(() => {}));

function refusal(statusCode: number, error: string, message: string, violations?: Record<string, string[]>) {
  return fn(async (): Promise<never> => Promise.reject({ statusCode, error, message, violations }));
}

const offline = fn(async (): Promise<never> => Promise.reject(new TypeError("Failed to fetch")));

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

function field(dialog: Dialog) {
  return dialog.getByRole("textbox", { name: /SimBrief Pilot ID/ });
}

async function check(dialog: Dialog, simbriefUserId = PILOT_ID) {
  await userEvent.type(field(dialog), simbriefUserId);
  await userEvent.click(dialog.getByRole("button", { name: /^Check with SimBrief/ }));
}

async function checkAndSave(dialog: Dialog) {
  await check(dialog);
  await waitFor(() => expect(dialog.getByText(VERIFIED)).toBeVisible());
  await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));
}

const meta = {
  title: "Home/Next scheduled flight/Connect SimBrief",
  render: ({ refreshUser, ...args }) => (
    <UseAuth.Provider value={pilotSession({ ...rickDoe, simbriefUserId: args.current }, refreshUser)}>
      <ChangeSimbriefIdModal {...args} />
    </UseAuth.Provider>
  ),
  decorators: [withApi({ userService: { verifySimbriefUser: verified, updateOwnProfile: saved } })],
  args: {
    current: null,
    close: fn(),
    onSaved: fn(),
    refreshUser: fn(async () => {}),
  },
  argTypes: {
    close: { control: false },
    onSaved: { control: false },
    refreshUser: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Asks for the pilot's SimBrief Pilot ID, checks it with SimBrief, and saves it. It opens in two places:

- **Dashboard.** Add SimBrief ID on the Next scheduled flight card, for a pilot with no flight in progress and no ID
  yet. Once the ID is saved, the import dialog opens with the latest plan.
- **Account page.** Add ID or Change ID in the SimBrief pilot ID row, for every role. There the ID can also be changed
  or, by leaving the field empty, disconnected, which is a red confirm.

The first press checks the ID with SimBrief and shows the latest plan it holds, so the pilot can tell it's their
account; the second saves it. Editing the ID after the check asks SimBrief again. SimBrief only knows the numeric
Pilot ID, so anything else is refused before it is sent.
`,
      },
    },
  },
} satisfies Meta<SimbriefIdArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ConnectingSimbrief: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A pilot with no SimBrief ID pressed Add SimBrief ID on the dashboard. They enter their Pilot ID, SimBrief shows their latest plan, and they save it.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await expect(dialog.queryByText("Leave the field empty to disconnect SimBrief.")).toBeNull();
    await expect(dialog.getByRole("button", { name: /^Check with SimBrief/ })).toBeDisabled();

    await check(dialog);

    await waitFor(() => expect(dialog.getByText(VERIFIED)).toBeVisible());
    await expect(verified).toHaveBeenCalledWith(PILOT_ID);
    await expect(dialog.getByText("DLH80")).toBeInTheDocument();
    await expect(dialog.getByText("EDDF → KJFK")).toBeInTheDocument();
    await expect(dialog.getByText("A330-900 · D-AIMC")).toBeInTheDocument();
    await expect(saved).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: /^Save changes/ }));

    await waitFor(() => expect(args.onSaved).toHaveBeenCalledWith(PILOT_ID));
    await expect(saved).toHaveBeenCalledWith({ simbriefUserId: PILOT_ID });
    await expect(args.refreshUser).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const CheckingWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story: "Both presses are routine confirms, so ⌘↵ (Ctrl↵ off Apple devices) checks the ID and then saves it.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await userEvent.type(field(dialog), PILOT_ID);
    await pressConfirmShortcut(canvasElement);

    await waitFor(() => expect(dialog.getByText(VERIFIED)).toBeVisible());
    await pressConfirmShortcut(canvasElement);

    await waitFor(() => expect(args.onSaved).toHaveBeenCalledWith(PILOT_ID));
    await expect(verified).toHaveBeenCalledTimes(1);
    await expect(saved).toHaveBeenCalledWith({ simbriefUserId: PILOT_ID });
  },
};

export const ChangingTheId: Story = {
  args: { current: "654321" },
  parameters: {
    docs: {
      description: {
        story:
          "On the account page, a pilot with an ID replaces it. Nothing can be sent until the ID differs from the saved one, and the dialog says an empty field disconnects SimBrief.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change SimBrief ID");
    await expect(field(dialog)).toHaveValue("654321");
    await expect(dialog.getByText("Leave the field empty to disconnect SimBrief.")).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: /^Check with SimBrief/ })).toBeDisabled();

    await userEvent.clear(field(dialog));
    await checkAndSave(dialog);

    await waitFor(() => expect(args.onSaved).toHaveBeenCalledWith(PILOT_ID));
    await expect(verified).toHaveBeenCalledWith(PILOT_ID);
    await expect(saved).toHaveBeenCalledWith({ simbriefUserId: PILOT_ID });
  },
};

export const EditingAfterTheCheck: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot edited the ID after SimBrief showed its plan, so the plan goes away and the next press asks SimBrief again instead of saving.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await check(dialog);
    await waitFor(() => expect(dialog.getByText(VERIFIED)).toBeVisible());

    await userEvent.type(field(dialog), "7");

    await expect(dialog.queryByText(VERIFIED)).toBeNull();
    await userEvent.click(dialog.getByRole("button", { name: /^Check with SimBrief/ }));

    await waitFor(() => expect(verified).toHaveBeenLastCalledWith("1234567"));
    await expect(saved).not.toHaveBeenCalled();
  },
};

export const Disconnecting: Story = {
  args: { current: PILOT_ID },
  parameters: {
    docs: {
      description: {
        story:
          "On the account page, the pilot clears the field to disconnect SimBrief. The confirm turns into a red Disconnect, which never takes ⌘↵, and saves no ID without asking SimBrief.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change SimBrief ID");
    await userEvent.clear(field(dialog));
    await userEvent.click(dialog.getByText("Leave the field empty to disconnect SimBrief."));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(saved).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Disconnect" }));

    await waitFor(() => expect(args.onSaved).toHaveBeenCalledWith(null));
    await expect(saved).toHaveBeenCalledWith({ simbriefUserId: null });
    await expect(verified).not.toHaveBeenCalled();
    await expect(args.refreshUser).toHaveBeenCalled();
  },
};

export const DigitsOnly: Story = {
  parameters: {
    docs: {
      description: {
        story: "The pilot typed their SimBrief username instead of the numeric Pilot ID, so nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await check(dialog, "rickdoe");

    await waitFor(() => expect(dialog.getByText("Use digits only, as shown on your SimBrief account")).toBeVisible());
    await expect(verified).not.toHaveBeenCalled();
  },
};

export const TooLong: Story = {
  parameters: {
    docs: {
      description: { story: "The ID is longer than any SimBrief Pilot ID, so nothing is sent." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await check(dialog, "1234567890123456");

    await waitFor(() => expect(dialog.getByText("Use at most 15 digits")).toBeVisible());
    await expect(verified).not.toHaveBeenCalled();
  },
};

export const UnknownToSimbrief: Story = {
  decorators: [
    withApi({
      userService: { verifySimbriefUser: refusal(404, "Not Found", "SimBrief account with given ID does not exist.") },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story: "SimBrief has no account with this ID, so the dialog says so under the field and nothing is saved.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await check(dialog, "999999");

    await waitFor(() =>
      expect(
        dialog.getByText("SimBrief doesn’t know this ID. Check it in your SimBrief account settings."),
      ).toBeVisible(),
    );
    await expect(saved).not.toHaveBeenCalled();
  },
};

export const SimbriefNotAnswering: Story = {
  decorators: [
    withApi({ userService: { verifySimbriefUser: refusal(502, "Bad Gateway", "SimBrief is unavailable.") } }),
  ],
  parameters: {
    docs: {
      description: { story: "SimBrief didn't answer the check, so the dialog says to try again in a moment." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await check(dialog);

    await expect(await dialog.findByRole("alert")).toHaveTextContent("SimBrief didn’t answer. Try again in a moment.");
    await expect(dialog.getByRole("button", { name: /^Check with SimBrief/ })).toBeEnabled();
  },
};

export const CheckFailed: Story = {
  decorators: [
    withApi({ userService: { verifySimbriefUser: refusal(500, "Internal Server Error", "Internal server error") } }),
  ],
  parameters: {
    docs: {
      description: { story: "The API failed while checking the ID, so the dialog says to try again in a moment." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await check(dialog);

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Couldn’t check the ID with SimBrief right now. Try again in a moment.",
    );
  },
};

export const CheckUnreachable: Story = {
  decorators: [withApi({ userService: { verifySimbriefUser: offline } })],
  parameters: {
    docs: {
      description: { story: "The check never reached MyPreflight, so the dialog asks to check the connection." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await check(dialog);

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Can’t reach MyPreflight. Check your connection and try again.",
    );
  },
};

export const Checking: Story = {
  decorators: [withApi({ userService: { verifySimbriefUser: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "SimBrief hasn't answered the check yet, so the confirm reads Checking…, the field is locked and neither button can be pressed.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await check(dialog);

    await waitFor(() => expect(dialog.getByRole("button", { name: /Checking/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(field(dialog)).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(PILOT_ID);
  },
};

export const Saving: Story = {
  decorators: [withApi({ userService: { verifySimbriefUser: verified, updateOwnProfile: unanswered } })],
  parameters: {
    docs: {
      description: {
        story: "The ID checked out and the API hasn't answered the save yet, so the confirm reads Saving….",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await checkAndSave(dialog);

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith({ simbriefUserId: PILOT_ID });
    await expect(args.onSaved).not.toHaveBeenCalled();
  },
};

export const SaveRefused: Story = {
  decorators: [
    withApi({
      userService: {
        verifySimbriefUser: verified,
        updateOwnProfile: refusal(400, "Bad Request", "SimBrief account with given ID does not exist."),
      },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The API checks the ID with SimBrief again before storing it and refused it this time, so the dialog says the ID wasn't accepted.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await checkAndSave(dialog);

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "The SimBrief ID wasn’t accepted. Check it and try again.",
    );
    await expect(args.refreshUser).not.toHaveBeenCalled();
    await expect(args.onSaved).not.toHaveBeenCalled();
  },
};

export const SaveRefusedField: Story = {
  decorators: [
    withApi({
      userService: {
        verifySimbriefUser: verified,
        updateOwnProfile: refusal(400, "Bad Request", "Bad Request", {
          simbriefUserId: ["Simbrief user ID must be a number."],
        }),
      },
    }),
  ],
  parameters: {
    docs: {
      description: { story: "The API refused the field itself, so its reason shows under the field." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await checkAndSave(dialog);

    await waitFor(() => expect(dialog.getByText("Simbrief user ID must be a number.")).toBeVisible());
  },
};

export const SaveFailed: Story = {
  decorators: [
    withApi({
      userService: {
        verifySimbriefUser: verified,
        updateOwnProfile: refusal(500, "Internal Server Error", "Internal server error"),
      },
    }),
  ],
  parameters: {
    docs: {
      description: { story: "The API failed while saving, so the dialog says to try again in a moment." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await checkAndSave(dialog);

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Couldn’t save the SimBrief ID right now. Try again in a moment.",
    );
  },
};

export const SaveUnreachable: Story = {
  decorators: [withApi({ userService: { verifySimbriefUser: verified, updateOwnProfile: offline } })],
  parameters: {
    docs: {
      description: { story: "The save never reached MyPreflight, so the dialog asks to check the connection." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await checkAndSave(dialog);

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Can’t reach MyPreflight. Check your connection and try again.",
    );
  },
};

export const NotNow: Story = {
  parameters: {
    docs: {
      description: { story: "Cancel and Escape both close it and nothing is saved." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Connect SimBrief");
    await userEvent.type(field(dialog), PILOT_ID);
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(verified).not.toHaveBeenCalled();
    await expect(saved).not.toHaveBeenCalled();
  },
};
