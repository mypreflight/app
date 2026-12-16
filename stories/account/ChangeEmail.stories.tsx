import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { ChangeEmailModal } from "~/features/user/components/ChangeEmailModal";
import { UserRole } from "~/features/user/model/user.model";
import { withApi } from "../support/api";
import { signedInAs } from "../support/auth";
import { openedDialog } from "../support/modal";

const NEW_EMAIL = "rick.doe@example.net";
const PASSWORD = "P@$$w0rd-cabin";

const requested = fn(async () => {});

function refusal(statusCode: number, error: string, message: string, violations?: Record<string, string[]>) {
  return fn(async () => Promise.reject({ statusCode, error, message, violations }));
}

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

async function requestChange(dialog: Dialog, newEmail = NEW_EMAIL) {
  await userEvent.type(dialog.getByLabelText(/New email address/), newEmail);
  await userEvent.type(dialog.getByLabelText(/Current password/), PASSWORD);
  await userEvent.click(dialog.getByRole("button", { name: /^Send confirmation link/ }));
}

const meta = {
  title: "Account/Change email",
  component: ChangeEmailModal,
  decorators: [withApi({ userService: { requestEmailChange: requested } }), signedInAs(UserRole.CabinCrew)],
  args: {
    close: fn(),
    onRequested: fn(),
    onUnavailable: fn(),
  },
  argTypes: {
    close: { control: false },
    onRequested: { control: false },
    onUnavailable: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Change email in the Email row of the account page, for every role. It takes the new address and the
current password, and asks the API to email a confirmation link to the new address. The address only changes when the
link is opened, which signs the account out everywhere.

The API's refusals are told apart by their message: a wrong password, an address that is the current one or already in
use are said under their field; an account with no password, which signs in with Google only, closes the dialog and the
Email row says the address is managed with Google; anything else is said in the dialog.
`,
      },
    },
  },
} satisfies Meta<typeof ChangeEmailModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const RequestingTheChange: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Rick asks to move his account to a new address. The dialog says he keeps signing in with the current one until he opens the link.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await expect(dialog.getByText("cabin-crew@example.com")).toBeInTheDocument();
    await expect(dialog.getByText("every device, including this one")).toBeInTheDocument();

    await requestChange(dialog);

    await waitFor(() => expect(args.onRequested).toHaveBeenCalledWith(NEW_EMAIL));
    await expect(requested).toHaveBeenCalledWith(NEW_EMAIL, PASSWORD);
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const RequestingWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: { story: "A routine confirm, so ⌘↵ (Ctrl↵ off Apple devices) sends the link from any field." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await userEvent.type(dialog.getByLabelText(/New email address/), NEW_EMAIL);
    await userEvent.type(dialog.getByLabelText(/Current password/), PASSWORD);
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() => expect(requested).toHaveBeenCalledWith(NEW_EMAIL, PASSWORD));
    await waitFor(() => expect(args.onRequested).toHaveBeenCalledWith(NEW_EMAIL));
  },
};

export const FieldsRequired: Story = {
  parameters: {
    docs: {
      description: {
        story: "Send was pressed on an empty form, so each field asks for its value and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await userEvent.click(dialog.getByRole("button", { name: /^Send confirmation link/ }));

    await waitFor(() => expect(dialog.getByText("Enter your current password")).toBeVisible());
    await expect(dialog.getByText("Enter the new email address")).toBeVisible();
    await expect(requested).not.toHaveBeenCalled();
  },
};

export const NotAnEmailAddress: Story = {
  parameters: {
    docs: {
      description: { story: "The new address isn't an email address, so the form says so and nothing is sent." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await requestChange(dialog, "rick.doe");

    await waitFor(() => expect(dialog.getByText("Enter a valid email address")).toBeVisible());
    await expect(requested).not.toHaveBeenCalled();
  },
};

export const WrongPassword: Story = {
  decorators: [
    withApi({ userService: { requestEmailChange: refusal(401, "Unauthorized", "Credentials are incorrect.") } }),
  ],
  parameters: {
    docs: {
      description: {
        story: "The API refused the password, so the dialog says so under it and stays open. Rick stays signed in.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await requestChange(dialog);

    await waitFor(() => expect(dialog.getByText("That is not your current password.")).toBeVisible());
    await expect(args.onRequested).not.toHaveBeenCalled();
  },
};

export const SameAddress: Story = {
  decorators: [
    withApi({
      userService: {
        requestEmailChange: refusal(400, "Bad Request", "New email address must be different from the current one."),
      },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story: "Rick typed the address he already signs in with, so the dialog says so under the new address.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await requestChange(dialog, "cabin-crew@example.com");

    await waitFor(() =>
      expect(dialog.getByText("Your new address must be different from the one you sign in with now.")).toBeVisible(),
    );
    await expect(args.onRequested).not.toHaveBeenCalled();
  },
};

export const AddressInUse: Story = {
  decorators: [
    withApi({ userService: { requestEmailChange: refusal(409, "Conflict", "This email address is already in use.") } }),
  ],
  parameters: {
    docs: {
      description: { story: "Another account already uses the new address, so the dialog says so under it." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await requestChange(dialog, "operations@example.com");

    await waitFor(() => expect(dialog.getByText("That address is already in use.")).toBeVisible());
    await expect(args.onRequested).not.toHaveBeenCalled();
    await expect(args.onUnavailable).not.toHaveBeenCalled();
  },
};

export const NoPasswordToProve: Story = {
  decorators: [
    withApi({
      userService: {
        requestEmailChange: refusal(
          409,
          "Conflict",
          "This account signs in with Google and has no password to change.",
        ),
      },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "The account signs in with Google only and has no password, so the address can't be changed here. The dialog hands the reason to the Email row and closes.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await requestChange(dialog);

    await waitFor(() =>
      expect(args.onUnavailable).toHaveBeenCalledWith(
        "This account signs in with Google and has no password to prove, so its address can’t be changed here. Manage the address with Google instead.",
      ),
    );
    await expect(args.onRequested).not.toHaveBeenCalled();
  },
};

export const RefusedField: Story = {
  decorators: [
    withApi({
      userService: {
        requestEmailChange: refusal(400, "Bad Request", "Bad Request", { newEmail: ["newEmail must be an email"] }),
      },
    }),
  ],
  parameters: {
    docs: {
      description: {
        story: "The API refused a field the form let through, so its own reason shows under that field.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await requestChange(dialog);

    await waitFor(() => expect(dialog.getByText("newEmail must be an email")).toBeVisible());
  },
};

export const ServerFailure: Story = {
  decorators: [
    withApi({ userService: { requestEmailChange: refusal(500, "Internal Server Error", "Internal server error") } }),
  ],
  parameters: {
    docs: {
      description: { story: "The API failed on its side, so the dialog says to try again in a moment." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await requestChange(dialog);

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Couldn’t request the change right now. Try again in a moment.",
    );
    await expect(args.onRequested).not.toHaveBeenCalled();
  },
};

export const Rejected: Story = {
  decorators: [withApi({ userService: { requestEmailChange: refusal(400, "Bad Request", "Bad Request") } })],
  parameters: {
    docs: {
      description: { story: "The API refused the request for a reason the app doesn't recognise." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await requestChange(dialog);

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "The change couldn’t be requested. Check the form and try again.",
    );
  },
};

export const MyPreflightUnreachable: Story = {
  decorators: [
    withApi({ userService: { requestEmailChange: fn(async () => Promise.reject(new TypeError("Failed to fetch"))) } }),
  ],
  parameters: {
    docs: {
      description: { story: "The request never reached MyPreflight, so the dialog asks to check the connection." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await requestChange(dialog);

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Can’t reach MyPreflight. Check your connection and try again.",
    );
  },
};

const unanswered = fn(() => new Promise<never>(() => {}));

export const Sending: Story = {
  decorators: [withApi({ userService: { requestEmailChange: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered yet, so the confirm reads Sending…, the fields are locked and neither button can be pressed.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await requestChange(dialog);

    await waitFor(() => expect(dialog.getByRole("button", { name: /Sending/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(dialog.getByLabelText(/New email address/)).toBeDisabled();
    await expect(dialog.getByLabelText(/Current password/)).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(NEW_EMAIL, PASSWORD);
  },
};

export const KeepingTheAddress: Story = {
  parameters: {
    docs: {
      description: { story: "Cancel and Escape both close it and nothing is sent." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change email");
    await userEvent.type(dialog.getByLabelText(/New email address/), NEW_EMAIL);
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(requested).not.toHaveBeenCalled();
  },
};
