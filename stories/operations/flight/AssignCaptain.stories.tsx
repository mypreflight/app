import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { AssignCaptainModal } from "~/features/flight/components/Modal/AssignCaptainModal";
import { type Flight, FlightStatus } from "~/features/flight/model/flight.model";
import { alanDoe, michaelDoe } from "../../fixtures/fleet";
import { plannedFlight } from "../../fixtures/operationsFlight";
import { withApi } from "../../support/api";
import { openedDialog } from "../../support/modal";

function releasedTo(captain: typeof alanDoe | null): Flight {
  const flight = plannedFlight(FlightStatus.Ready);
  flight.pilot =
    captain === null
      ? null
      : { id: captain.id, name: captain.name, pilotLicenseId: captain.pilotLicenseId, totalFlightTime: 0 };

  return flight;
}

const releasedToAlan = releasedTo(alanDoe);
const pilotById = fn(async () => alanDoe);
const pilotByLicense = fn(async () => michaelDoe);

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

function captainField(dialog: Dialog) {
  return dialog.getByRole("textbox", { name: /^Captain’s license ID or email/ });
}

const meta = {
  title: "Operations/Flight/Change captain",
  component: AssignCaptainModal,
  decorators: [withApi({ userService: { fetchUserById: pilotById, fetchUserByLicenseId: pilotByLicense } })],
  args: {
    flight: releasedToAlan,
    defaultCaptainId: alanDoe.id,
    assign: fn(),
    cancel: fn(),
  },
  argTypes: {
    flight: { control: false },
    defaultCaptainId: { control: false },
    assign: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Change captain in the header of a Ready flight's Operations pages, or Assign captain when it has none. A flight is released to one captain, and only they can check in, so Operations give it to another pilot here until someone checks in. The pilot is found by license ID or by the email address they sign in with, and only a pilot is ever found. When the API refuses, such as a pilot who checked in meanwhile, the page says why and the dialog stays open.",
      },
    },
  },
} satisfies Meta<typeof AssignCaptainModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const GivingItToAnotherPilot: Story = {
  parameters: {
    docs: {
      description: {
        story: "Alan Doe can't fly LH82, so Operations clear him, find Michael Doe by his license ID and assign him.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change captain");
    await expect(dialog.getByText(/is released to/)).toHaveTextContent(
      "Flight LH82 is released to Alan Doe. Only the captain can check in to it.",
    );
    await waitFor(() => expect(captainField(dialog)).toHaveValue("UK-34560"));

    await userEvent.click(dialog.getByRole("button", { name: "Clear selected pilot" }));
    await userEvent.type(captainField(dialog), "UK-98540");
    await expect(await dialog.findByText("Michael Doe")).toBeVisible();
    await userEvent.click(dialog.getByRole("button", { name: "Assign captain LH82" }));

    await waitFor(() => expect(args.assign).toHaveBeenCalledWith(releasedToAlan.id, michaelDoe.id));
  },
};

export const AssigningAFirstCaptain: Story = {
  args: { flight: releasedTo(null), defaultCaptainId: null },
  parameters: {
    docs: {
      description: {
        story:
          "LH82 was released before Operations named captains, so it has none and no pilot can check in until Operations assign one.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change captain");
    await expect(dialog.getByText(/no pilot can check in/)).toBeVisible();

    await userEvent.click(dialog.getByRole("button", { name: "Assign captain LH82" }));

    await waitFor(() => expect(dialog.getByText("Find the captain by license ID or email")).toBeVisible());
    await expect(args.assign).not.toHaveBeenCalled();
  },
};
