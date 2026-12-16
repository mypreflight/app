import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { Tracking } from "~/features/flight";
import { UpdateTrackingModal } from "~/features/flight/components/Modal/UpdateTrackingModal";
import { plannedFlight } from "../../fixtures/operationsFlight";
import { openedDialog } from "../../support/modal";

const flight = plannedFlight();

const meta = {
  title: "Operations/Flight/Change flight visibility",
  component: UpdateTrackingModal,
  args: {
    flight,
    update: fn(),
    cancel: fn(),
  },
  argTypes: {
    flight: { control: false },
    update: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from the eye button in the header of a flight's Operations pages, at any point in the flight. It holds who can follow the flight on the tracking map: nobody else (Disabled), whoever has the tracking link (Private) or anyone (Public). Copying the tracking link and opening the map are off while it is Disabled.",
      },
    },
  },
} satisfies Meta<typeof UpdateTrackingModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const MakingItPublic: Story = {
  parameters: {
    docs: {
      description: {
        story: "LH82 is tracked privately, through its link, and Operations open it to anyone on the internet.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change flight visibility");
    const disabled = dialog.getByRole("radio", { name: "Disabled" });
    const shared = dialog.getByRole("radio", { name: "Private" });
    const open = dialog.getByRole("radio", { name: "Public" });

    await expect(shared).toBeChecked();
    await expect(disabled).toHaveAccessibleDescription(
      "Flight is visible only to you and cannot be tracked by third parties.",
    );
    await expect(shared).toHaveAccessibleDescription(
      "Flight is visible only to you and people you share tracking link with.",
    );
    await expect(open).toHaveAccessibleDescription("Flight is visible for anyone on the internet.");

    await userEvent.click(dialog.getByText("Public"));
    await expect(open).toBeChecked();
    await userEvent.click(dialog.getByRole("button", { name: "Save changes" }));

    await expect(args.update).toHaveBeenCalledWith(flight.id, Tracking.Public);
  },
};

export const HidingItWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations turn tracking off and save with ⌘↵ (Ctrl↵ off Apple devices).",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change flight visibility");
    await userEvent.click(dialog.getByRole("radio", { name: "Disabled" }));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(args.update).toHaveBeenCalledWith(flight.id, Tracking.Disabled);
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: {
      description: { story: "Operations picked Public, then Cancel and Escape both close it without saving." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change flight visibility");
    await userEvent.click(dialog.getByRole("radio", { name: "Public" }));
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.update).not.toHaveBeenCalled();
  },
};
