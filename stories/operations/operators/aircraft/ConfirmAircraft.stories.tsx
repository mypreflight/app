import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { ConfirmAircraftModal } from "~/features/aircraft/components/AircraftDetails/ConfirmAircraftModal";
import { americanAirlines, n117nn } from "../../../fixtures/fleet";
import { openedDialog } from "../../../support/modal";

const meta = {
  title: "Operations/Operators/Aircraft/Confirm aircraft",
  component: ConfirmAircraftModal,
  args: {
    aircraft: n117nn,
    operatorName: americanAirlines.shortName,
    pending: false,
    confirm: fn(),
    cancel: fn(),
  },
  argTypes: {
    aircraft: { control: false },
    confirm: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Confirm correctness at the top of the page of an aircraft a SimBrief import added to the fleet, for Operations. The pilot typed its registration and type into SimBrief, so the dialog asks Operations to confirm only a real aircraft of the operator, and to fix anything wrong with Update airframe data first. Once confirmed, the button is gone.",
      },
    },
  },
} satisfies Meta<typeof ConfirmAircraftModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Asking: Story = {
  parameters: {
    docs: {
      description: {
        story: "A pilot's SimBrief plan added N117NN as an American Airlines A321. Operations checked it and confirm.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Confirm N117NN");
    await expect(dialog.getByText(/N117NN was added to the fleet by a SimBrief import/)).toBeInTheDocument();
    await expect(
      dialog.getByText(/Confirm only if N117NN is a real Airbus A321-200 of American Airlines\./),
    ).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: /Confirm aircraft/ }));
    await expect(args.confirm).toHaveBeenCalledTimes(1);
  },
};

export const ConfirmingWithTheKeyboard: Story = {
  parameters: {
    docs: { description: { story: "A routine confirm, so ⌘↵ (Ctrl↵ off Apple devices) confirms it too." } },
  },
  play: async ({ canvasElement, args }) => {
    await openedDialog(canvasElement, "Confirm N117NN");
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(args.confirm).toHaveBeenCalledTimes(1);
  },
};

export const NotYet: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations want to check the registration first: Cancel and Escape both close it without confirming.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Confirm N117NN");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.confirm).not.toHaveBeenCalled();
  },
};

export const Confirming: Story = {
  args: { pending: true },
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered yet: the confirm reads Confirming, neither button can be pressed, and ⌘↵ does nothing.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Confirm N117NN");
    await expect(dialog.getByRole("button", { name: /Confirming/ })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.confirm).not.toHaveBeenCalled();
  },
};
