import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { SignOutDeviceModal } from "~/features/auth/components/SignOutDeviceModal";
import { AuthClient, type AuthSession } from "~/features/auth/model/auth.model";
import { dateToIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { openedDialog } from "../support/modal";

const simPc: AuthSession = {
  id: "b93e71a4-0d5f-4c28-8a6e-f1c47d2b9e03",
  client: AuthClient.Transponder,
  deviceName: "SIM-PC",
  createdAt: "2026-10-28T18:02:00.000Z",
  lastUsedAt: "2026-11-01T12:31:00.000Z",
  expiresAt: "2026-11-27T18:02:00.000Z",
  current: false,
};

const tablet: AuthSession = {
  id: "e2a85c17-93bd-4f06-b7d1-5c0e9a3f8b24",
  client: AuthClient.Web,
  deviceName: null,
  createdAt: "2026-10-12T20:15:00.000Z",
  lastUsedAt: "2026-10-26T21:48:00.000Z",
  expiresAt: "2026-11-11T20:15:00.000Z",
  current: false,
};

const unanswered = () => new Promise<never>(() => {});

const meta = {
  title: "Account/Sign out device",
  component: SignOutDeviceModal,
  args: {
    session: simPc,
    signOut: fn(async () => {}),
    close: fn(),
    onSignedOut: fn(),
  },
  argTypes: {
    session: { control: false },
    signOut: { control: false },
    close: { control: false },
    onSignedOut: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Sign out beside a browser or Transponder in the Signed-in devices section of the account page, for every role; the device the page runs in has no such button. It says what signing that device out means, and the confirm is red and never takes ⌘↵, because a signed-out Transponder stops sending flight data until the pilot signs it in again. A failed request keeps the dialog open with the reason.",
      },
    },
  },
} satisfies Meta<typeof SignOutDeviceModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const SigningOutTheTransponder: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot signs out the Transponder on their sim PC. The dialog warns it stops sending flight data until they sign it in again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Sign out device");
    await expect(
      dialog.getByText(
        "The Transponder on SIM-PC will be signed out and stop sending flight data until you sign it in again.",
      ),
    ).toBeInTheDocument();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.signOut).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Sign out" }));

    await expect(args.signOut).toHaveBeenCalledWith(simPc);
    await waitFor(() => expect(args.onSignedOut).toHaveBeenCalled());
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const SigningOutABrowser: Story = {
  args: { session: tablet },
  parameters: {
    docs: {
      description: {
        story:
          "A browser has no device name, so the dialog tells it apart by when it signed in, in UTC, and says it will have to sign in again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Sign out device");
    const signedInOn = dateToIcaoDate(new Date(tablet.createdAt));
    await expect(
      dialog.getByText(
        `The browser signed in at ${signedInOn} 20:15z will be signed out and will have to sign in again.`,
      ),
    ).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: "Sign out" }));

    await expect(args.signOut).toHaveBeenCalledWith(tablet);
    await waitFor(() => expect(args.onSignedOut).toHaveBeenCalled());
  },
};

export const SigningOut: Story = {
  args: { signOut: fn(unanswered) },
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered yet, so the confirm reads Signing out… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Sign out device");
    await userEvent.click(dialog.getByRole("button", { name: "Sign out" }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Signing out/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(args.signOut).toHaveBeenCalledTimes(1);
    await expect(args.onSignedOut).not.toHaveBeenCalled();
  },
};

export const SignOutFailed: Story = {
  args: { signOut: fn(() => Promise.reject({ statusCode: 500, error: "Internal Server Error", message: "" })) },
  parameters: {
    docs: {
      description: {
        story: "The API failed to end the session, so the dialog stays open, says so, and the pilot can try again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Sign out device");
    await userEvent.click(dialog.getByRole("button", { name: "Sign out" }));

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Couldn’t sign out this device right now. Try again in a moment.",
    );
    await expect(dialog.getByRole("button", { name: "Sign out" })).toBeEnabled();
    await expect(args.onSignedOut).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const MyPreflightUnreachable: Story = {
  args: { signOut: fn(() => Promise.reject(new TypeError("Failed to fetch"))) },
  parameters: {
    docs: {
      description: {
        story: "The request never reached MyPreflight, so the dialog asks the pilot to check their connection.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Sign out device");
    await userEvent.click(dialog.getByRole("button", { name: "Sign out" }));

    await expect(await dialog.findByRole("alert")).toHaveTextContent(
      "Can’t reach MyPreflight. Check your connection and try again.",
    );
    await expect(args.onSignedOut).not.toHaveBeenCalled();
  },
};

export const KeepingTheDevice: Story = {
  parameters: {
    docs: {
      description: { story: "The pilot changed their mind: Cancel and Escape both close it and the device stays." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Sign out device");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.signOut).not.toHaveBeenCalled();
  },
};
