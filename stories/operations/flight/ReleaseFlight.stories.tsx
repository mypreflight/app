import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { ReleaseFlightModal } from "~/features/flight/components/Modal/ReleaseFlightModal";
import { formatDate } from "~/shared/lib/time";
import { alanDoe } from "../../fixtures/fleet";
import { plannedFlight } from "../../fixtures/operationsFlight";
import { withApi } from "../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../support/modal";

const flight = plannedFlight();

const pilotByLicense = fn(async () => alanDoe);
const pilotByEmail = fn(async () => alanDoe);
const pilotById = fn(async () => alanDoe);
const noPilotByEmail = fn(async () => {
  throw [];
});

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

function captainField(dialog: Dialog) {
  return dialog.getByRole("textbox", { name: /^Captain’s license ID or email/ });
}

const meta = {
  title: "Operations/Flight/Release flight",
  component: ReleaseFlightModal,
  decorators: [
    withApi({
      userService: { fetchUserByLicenseId: pilotByLicense, fetchUserByEmail: pilotByEmail, fetchUserById: pilotById },
    }),
  ],
  args: {
    flight,
    defaultCaptainId: null,
    release: fn(),
    cancel: fn(),
  },
  argTypes: {
    flight: { control: false },
    defaultCaptainId: { control: false },
    release: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Release to captain in the header of a flight's Operations pages, while the flight is still being planned and has a preliminary loadsheet. It names the flight, its route and its scheduled takeoff, and asks for the captain: Operations find the pilot by their license ID or the email address they sign in with, and only a pilot is ever found. A flight that is a leg of one of the operator's rotations starts with the rotation's pilot. It says what releasing ends: once the flight is Ready only its captain can start it, and Operations can no longer remove it or change its schedule. When the API refuses the release, such as a loadsheet with more passengers than the cabin seats, the page says why and the dialog stays open.",
      },
    },
  },
} satisfies Meta<typeof ReleaseFlightModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Releasing: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations finished planning LH82 from Frankfurt to New York, find Alan Doe by his license ID and release it to him.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Release flight");
    await expect(dialog.getByText(/You are going to release flight/)).toHaveTextContent(
      `You are going to release flight LH82 from Frankfurt (FRA) to New York (JFK), departing at ${formatDate(flight.timesheet.scheduled.takeoffTime)}.`,
    );
    await expect(dialog.getByText(/only its captain will be able to start the flight plan/)).toHaveTextContent(
      "Removing a flight and changing the schedule won’t be available anymore.",
    );

    await userEvent.type(captainField(dialog), "uk-34560");

    await waitFor(() => expect(pilotByLicense).toHaveBeenCalledWith("UK-34560"));
    await expect(await dialog.findByText("Alan Doe")).toBeVisible();
    await expect(dialog.getByText("License: UK-34560")).toBeVisible();

    await userEvent.click(dialog.getByRole("button", { name: "Release flight LH82" }));

    await waitFor(() => expect(args.release).toHaveBeenCalledWith(flight.id, alanDoe.id));
    await expect(args.cancel).not.toHaveBeenCalled();
  },
};

export const FindingTheCaptainByEmail: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations know the pilot by the address they sign in with. The lookup waits until the address is typed in full, and never takes the part before the @ for a license ID.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Release flight");
    await userEvent.type(captainField(dialog), alanDoe.email);

    await waitFor(() => expect(pilotByEmail).toHaveBeenCalledWith(alanDoe.email));
    await expect(pilotByEmail).toHaveBeenCalledTimes(1);
    await expect(pilotByLicense).not.toHaveBeenCalled();
    await expect(await dialog.findByText("Alan Doe")).toBeVisible();

    await pressConfirmShortcut(canvasElement);

    await waitFor(() => expect(args.release).toHaveBeenCalledWith(flight.id, alanDoe.id));
  },
};

export const ReleasingARotationLeg: Story = {
  args: { defaultCaptainId: alanDoe.id },
  parameters: {
    docs: {
      description: {
        story:
          "LH82 is a leg of Alan Doe's rotation, so the dialog opens with him as the captain, and Operations release it with ⌘↵ (Ctrl↵ off Apple devices).",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Release flight");

    await waitFor(() => expect(captainField(dialog)).toHaveValue("UK-34560"));
    await expect(dialog.getByText("Alan Doe")).toBeVisible();
    await pressConfirmShortcut(canvasElement);

    await waitFor(() => expect(args.release).toHaveBeenCalledWith(flight.id, alanDoe.id));
  },
};

export const NoPilotBehindTheAddress: Story = {
  decorators: [withApi({ userService: { fetchUserByEmail: noPilotByEmail } })],
  parameters: {
    docs: {
      description: {
        story:
          "No pilot signs in with the address typed (it may belong to someone in Operations, whom the lookup never finds), so the field says to check it with the pilot and the flight can't be released without a captain.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Release flight");
    await userEvent.type(captainField(dialog), "operations@example.com");

    await expect(
      await dialog.findByText("No pilot signs in with this email address. Check it with the pilot"),
    ).toBeVisible();

    await userEvent.click(dialog.getByRole("button", { name: "Release flight LH82" }));

    await waitFor(() => expect(dialog.getByText("Find the captain by license ID or email")).toBeVisible());
    await expect(args.release).not.toHaveBeenCalled();
  },
};

export const KeepingItInPlanning: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations want to change something first: Cancel and Escape both close it and the flight stays as it was.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Release flight");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.release).not.toHaveBeenCalled();
  },
};
