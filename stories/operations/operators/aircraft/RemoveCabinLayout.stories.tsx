import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { RemoveCabinLayoutModal } from "~/features/aircraft/components/AircraftDetails/RemoveCabinLayoutModal";
import { n724an } from "../../../fixtures/fleet";
import { openedDialog } from "../../../support/modal";

const meta = {
  title: "Operations/Operators/Aircraft/Remove cabin layout",
  component: RemoveCabinLayoutModal,
  args: {
    aircraft: n724an,
    remove: fn(),
    cancel: fn(),
  },
  argTypes: {
    aircraft: { control: false },
    remove: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Remove on the Cabin layout card of an aircraft's Seat layout tab, for Operations, once a layout is assigned. Without a cabin, the aircraft's flights get no passenger manifest, so the dialog says so. The confirm is red and never takes ⌘↵.",
      },
    },
  },
} satisfies Meta<typeof RemoveCabinLayoutModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Confirming: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations take AA's 777-300ER cabin off N724AN, and the dialog warns what that does to its flights.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove cabin layout");
    await expect(
      dialog.getByText(
        "N724AN will no longer have a cabin. Flights on this aircraft will generate no passenger manifest.",
      ),
    ).toBeInTheDocument();

    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
    await expect(args.remove).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Remove layout" }));
    await expect(args.remove).toHaveBeenCalledTimes(1);
  },
};

export const KeepingTheLayout: Story = {
  parameters: {
    docs: {
      description: { story: "Operations changed their mind: Cancel and Escape both close it without removing." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Remove cabin layout");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.remove).not.toHaveBeenCalled();
  },
};
