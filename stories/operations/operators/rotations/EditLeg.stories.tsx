import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { EditLegModal } from "~/features/rotation/components/EditLegModal";
import { RotationLeg } from "~/features/rotation/model/rotation.model";
import { boston, fleetAirports, newYork, philadelphia, shuttleLegs } from "../../../fixtures/fleet";
import { openedDialog, pressConfirmShortcut } from "../../../support/modal";

const philadelphiaNewYork = new RotationLeg(shuttleLegs[1]);

const asPlanned = {
  flightNumber: "AA4913",
  departureId: philadelphia.id,
  arrivalId: newYork.id,
  offBlockTime: new Date("2026-12-16T15:30:00.000Z"),
  onBlockTime: new Date("2026-12-16T16:45:00.000Z"),
};

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

async function setTime(dialog: Dialog, label: RegExp, value: string) {
  const field = dialog.getByRole("textbox", { name: label });
  await userEvent.clear(field);
  await userEvent.type(field, value);
  await userEvent.tab();
}

const meta = {
  title: "Operations/Operators/Rotations/Edit leg",
  component: EditLegModal,
  args: {
    leg: philadelphiaNewYork,
    airports: fleetAirports,
    onSave: fn(async () => true),
    onClose: fn(),
  },
  argTypes: {
    leg: { control: false },
    airports: { control: false },
    onSave: { control: false },
    onClose: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Edit on a leg in the Legs card of a draft rotation's page, for Operations. It holds the leg's flight number, airports and off-block and on-block times in UTC, and saves them at once. A ready rotation's legs can't be edited.",
      },
    },
  },
} satisfies Meta<typeof EditLegModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Retiming: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "AA4913 from Philadelphia to New York needs 20 minutes more block time. Operations move its on-block to 17:05 UTC.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit leg");
    await expect(dialog.getByRole("textbox", { name: /^Flight number/ })).toHaveValue("AA4913");
    await expect(dialog.getByText("Philadelphia Intl")).toBeInTheDocument();
    await expect(dialog.getByText("New York JFK")).toBeInTheDocument();
    await expect(dialog.getByRole("textbox", { name: /^Off-block time/ })).toHaveValue("16-12-2026 15:30");
    await expect(dialog.getByRole("textbox", { name: /^On-block time/ })).toHaveValue("16-12-2026 16:45");

    await setTime(dialog, /^On-block time/, "16-12-2026 17:05");
    await userEvent.click(dialog.getByRole("button", { name: /^Save leg/ }));

    await waitFor(() =>
      expect(args.onSave).toHaveBeenCalledWith({ ...asPlanned, onBlockTime: new Date("2026-12-16T17:05:00.000Z") }),
    );
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
};

export const Rerouting: Story = {
  parameters: {
    docs: {
      description: {
        story: "The leg now flies to Boston instead. Operations open the arrival, pick Boston and save with ⌘↵.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit leg");
    await userEvent.click(dialog.getByText("New York JFK"));
    await userEvent.keyboard("BOS");
    await userEvent.click(await within(document.body).findByRole("option", { name: /Boston Logan Intl/ }));
    await pressConfirmShortcut(canvasElement);

    await waitFor(() => expect(args.onSave).toHaveBeenCalledWith({ ...asPlanned, arrivalId: boston.id }));
  },
};

export const OnBlockBeforeOffBlock: Story = {
  parameters: {
    docs: {
      description: { story: "The on-block time was moved before the off-block time, so nothing is saved." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit leg");
    await setTime(dialog, /^On-block time/, "16-12-2026 15:00");
    await userEvent.click(dialog.getByRole("button", { name: /^Save leg/ }));

    await waitFor(() => expect(dialog.getByText("On-block must be later than off-block")).toBeVisible());
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

export const FlightNumberTooShort: Story = {
  parameters: {
    docs: {
      description: { story: "A one-character flight number is not a flight number, so the form says so." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit leg");
    const flightNumber = dialog.getByRole("textbox", { name: /^Flight number/ });
    await userEvent.clear(flightNumber);
    await userEvent.type(flightNumber, "A");
    await userEvent.click(dialog.getByRole("button", { name: /^Save leg/ }));

    await waitFor(() => expect(dialog.getByText("Flight number must be at least 2 characters")).toBeVisible());
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  args: { onSave: fn(async () => false) },
  parameters: {
    docs: {
      description: {
        story:
          "The API refused the change, because the rotation was marked ready meanwhile. The page's toast says why and the dialog stays open.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit leg");
    await userEvent.click(dialog.getByRole("button", { name: /^Save leg/ }));

    await waitFor(() => expect(args.onSave).toHaveBeenCalledWith(asPlanned));
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(dialog.getByRole("button", { name: /^Save leg/ })).toBeEnabled();
  },
};

export const KeepingTheLeg: Story = {
  parameters: {
    docs: {
      description: { story: "Operations changed their mind: Cancel and Escape both close it without saving." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit leg");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.onClose).toHaveBeenCalledTimes(2);
    await expect(args.onSave).not.toHaveBeenCalled();
  },
};
