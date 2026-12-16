import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { UseAuth } from "~/app-state/useAuth";
import { ChangePasswordModal } from "~/features/user/components/ChangePasswordModal";
import type { User } from "~/features/user/model/user.model";
import { pilotSession, rickDoe, rickDoeChangingEmail } from "../fixtures/pilot";
import { withApi } from "../support/api";
import { openedDialog } from "../support/modal";

type PasswordArgs = {
  user: User;
  close: () => void;
  onChanged: () => void;
  onUnavailable: (message: string) => void;
};

const CURRENT = "P@$$w0rd-cabin";
const NEW = "Tr1ple-Seven-Heavy";

const OTHER_SESSIONS = "Changing your password signs you out everywhere else. This session stays signed in.";
const PENDING_EMAIL =
  "It also cancels the email change waiting for confirmation — the link sent to the new address will stop working.";

const changed = fn(async () => {});

function refusal(statusCode: number, error: string, message: string, violations?: Record<string, string[]>) {
  return fn(async () => Promise.reject({ statusCode, error, message, violations }));
}

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

async function fillIn(dialog: Dialog, current: string, next: string, repeated = next) {
  await userEvent.type(dialog.getByLabelText(/^Current password/), current);
  await userEvent.type(dialog.getByLabelText(/^New password/), next);
  await userEvent.type(dialog.getByLabelText(/^Confirm new password/), repeated);
}

async function changePassword(dialog: Dialog) {
  await fillIn(dialog, CURRENT, NEW);
  await userEvent.click(dialog.getByRole("button", { name: /^Change password/ }));
}

const meta = {
  title: "Account/Change password",
  render: ({ user, ...args }) => (
    <UseAuth.Provider value={pilotSession(user, async () => {})}>
      <ChangePasswordModal {...args} />
    </UseAuth.Provider>
  ),
  decorators: [withApi({ userService: { changePassword: changed } })],
  args: {
    user: rickDoe,
    close: fn(),
    onChanged: fn(),
    onUnavailable: fn(),
  },
  argTypes: {
    user: { control: false },
    close: { control: false },
    onChanged: { control: false },
    onUnavailable: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Change password in the Password row of the account page, for every role. It takes the current password and
the new one twice, checks the new one against the password policy before sending, and warns that changing it signs
the account out everywhere else, and cancels an email change still waiting for confirmation.

The API's refusals are told apart by their message: a wrong current password, or a new one that is the same, is said
under its field; an account with no password, which signs in with Google only, closes the dialog and the Password row
says to manage it with Google; anything else is said in the dialog.
`,
      },
    },
  },
} satisfies Meta<PasswordArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ChangingThePassword: Story = {
  parameters: {
    docs: {
      description: {
        story: "Rick sets a new password. The dialog warns it signs him out on his other devices, but not this one.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await expect(dialog.getByText(OTHER_SESSIONS)).toBeInTheDocument();
    await expect(dialog.queryByText(PENDING_EMAIL)).toBeNull();
    await expect(
      dialog.getByText(
        "At least 12 characters, including an uppercase letter, a lowercase letter, a number and a symbol.",
      ),
    ).toBeInTheDocument();

    await changePassword(dialog);

    await waitFor(() => expect(args.onChanged).toHaveBeenCalled());
    await expect(changed).toHaveBeenCalledWith(CURRENT, NEW);
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const WithAnEmailChangePending: Story = {
  args: { user: rickDoeChangingEmail },
  parameters: {
    docs: {
      description: {
        story:
          "Rick asked to move his account to a new address and hasn't confirmed it, so the dialog also warns that the link he was sent will stop working.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await expect(dialog.getByText(OTHER_SESSIONS)).toBeInTheDocument();
    await expect(dialog.getByText(PENDING_EMAIL)).toBeInTheDocument();
  },
};

export const ChangingWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: { story: "A routine confirm, so ⌘↵ (Ctrl↵ off Apple devices) changes it from any field." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await fillIn(dialog, CURRENT, NEW);
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() => expect(changed).toHaveBeenCalledWith(CURRENT, NEW));
    await waitFor(() => expect(args.onChanged).toHaveBeenCalled());
  },
};

export const FieldsRequired: Story = {
  parameters: {
    docs: {
      description: { story: "Change was pressed on an empty form, so each field asks for its value." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await userEvent.click(dialog.getByRole("button", { name: /^Change password/ }));

    await waitFor(() => expect(dialog.getByText("Repeat your new password")).toBeVisible());
    await expect(dialog.getByText("Enter a new password")).toBeVisible();
    await expect(dialog.getByText("Enter your current password")).toBeVisible();
    await expect(changed).not.toHaveBeenCalled();
  },
};

export const WeakPassword: Story = {
  parameters: {
    docs: {
      description: {
        story: "The new password is too short for the policy, so the form says so before anything is sent.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await fillIn(dialog, CURRENT, "Sh0rt!");
    await userEvent.click(dialog.getByRole("button", { name: /^Change password/ }));

    await waitFor(() => expect(dialog.getByText("Use at least 12 characters")).toBeVisible());
    await expect(changed).not.toHaveBeenCalled();
  },
};

export const MissingASymbol: Story = {
  parameters: {
    docs: {
      description: { story: "The new password is long enough but has no symbol, so the form asks for one." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await fillIn(dialog, CURRENT, "TripleSevenHeavy1");
    await userEvent.click(dialog.getByRole("button", { name: /^Change password/ }));

    await waitFor(() => expect(dialog.getByText("Add a symbol")).toBeVisible());
    await expect(changed).not.toHaveBeenCalled();
  },
};

export const RepeatedWrong: Story = {
  parameters: {
    docs: {
      description: { story: "The repeated password doesn't match the new one, so the form says so under it." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await fillIn(dialog, CURRENT, NEW, "Tr1ple-Seven-Heavx");
    await userEvent.click(dialog.getByRole("button", { name: /^Change password/ }));

    await waitFor(() => expect(dialog.getByText("This does not match your new password")).toBeVisible());
    await expect(changed).not.toHaveBeenCalled();
  },
};

export const WrongCurrentPassword: Story = {
  decorators: [
    withApi({ userService: { changePassword: refusal(401, "Unauthorized", "Credentials are incorrect.") } }),
  ],
  parameters: {
    docs: {
      description: {
        story: "The API refused the current password, so the dialog says so under it. Rick stays signed in.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await changePassword(dialog);

    await waitFor(() => expect(dialog.getByText("That is not your current password.")).toBeVisible());
    await expect(args.onChanged).not.toHaveBeenCalled();
  },
};

export const SamePassword: Story = {
  decorators: [
    withApi({
      userService: {
        changePassword: refusal(400, "Bad Request", "New password must be different from the current one."),
      },
    }),
  ],
  parameters: {
    docs: {
      description: { story: "The new password is the current one, so the dialog says so under the new password." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await changePassword(dialog);

    await waitFor(() =>
      expect(dialog.getByText("Your new password must be different from your current one.")).toBeVisible(),
    );
    await expect(args.onChanged).not.toHaveBeenCalled();
  },
};

export const RefusedByPolicy: Story = {
  decorators: [
    withApi({
      userService: {
        changePassword: refusal(400, "Bad Request", "Bad Request", {
          newPassword: [
            "Password must be at least 12 characters long and include an uppercase letter, a lowercase letter, a number and a symbol.",
          ],
        }),
      },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story: "The API's own policy refused a password the form let through, so its reason shows under the field.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await changePassword(dialog);

    await waitFor(() =>
      expect(
        dialog.getByText(
          "Password must be at least 12 characters long and include an uppercase letter, a lowercase letter, a number and a symbol.",
        ),
      ).toBeVisible(),
    );
  },
};

export const NoPasswordToChange: Story = {
  decorators: [
    withApi({
      userService: {
        changePassword: refusal(409, "Conflict", "This account signs in with Google and has no password to change."),
      },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The account signs in with Google only and has no password, so the dialog hands the reason to the Password row and closes.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await changePassword(dialog);

    await waitFor(() =>
      expect(args.onUnavailable).toHaveBeenCalledWith(
        "This account signs in with Google and has no password to change. Manage your password with Google instead.",
      ),
    );
    await expect(args.onChanged).not.toHaveBeenCalled();
  },
};

export const ServerFailure: Story = {
  decorators: [
    withApi({ userService: { changePassword: refusal(500, "Internal Server Error", "Internal server error") } }),
  ],
  parameters: {
    docs: {
      description: { story: "The API failed on its side, so the dialog says to try again in a moment." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await changePassword(dialog);

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Couldn’t change your password right now. Try again in a moment.",
    );
  },
};

export const Rejected: Story = {
  decorators: [withApi({ userService: { changePassword: refusal(400, "Bad Request", "Bad Request") } })],
  parameters: {
    docs: {
      description: { story: "The API refused the change for a reason the app doesn't recognise." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await changePassword(dialog);

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Your password couldn’t be changed. Check the form and try again.",
    );
  },
};

export const MyPreflightUnreachable: Story = {
  decorators: [
    withApi({ userService: { changePassword: fn(async () => Promise.reject(new TypeError("Failed to fetch"))) } }),
  ],
  parameters: {
    docs: {
      description: { story: "The request never reached MyPreflight, so the dialog asks to check the connection." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await changePassword(dialog);

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Can’t reach MyPreflight. Check your connection and try again.",
    );
  },
};

const unanswered = fn(() => new Promise<never>(() => {}));

export const Changing: Story = {
  decorators: [withApi({ userService: { changePassword: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered yet, so the confirm reads Changing…, the fields are locked and neither button can be pressed.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await changePassword(dialog);

    await waitFor(() => expect(dialog.getByRole("button", { name: /Changing/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(dialog.getByLabelText(/^New password/)).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(CURRENT, NEW);
  },
};

export const KeepingThePassword: Story = {
  parameters: {
    docs: {
      description: { story: "Cancel and Escape both close it and nothing is sent." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change password");
    await userEvent.type(dialog.getByLabelText(/^Current password/), CURRENT);
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(changed).not.toHaveBeenCalled();
  },
};
