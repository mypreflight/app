import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { AddLegModal } from "~/features/rotation/components/AddLegModal";
import { boston, fleetAirports, newYork } from "../../../fixtures/fleet";
import { openedDialog, pressConfirmShortcut } from "../../../support/modal";

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

async function chooseArrival(dialog: Dialog, search: string, airport: RegExp) {
  await userEvent.click(dialog.getByRole("combobox", { name: /^Arrival/ }));
  await userEvent.keyboard(search);
  await userEvent.click(await within(document.body).findByRole("option", { name: airport }));
}

async function setTime(dialog: Dialog, label: RegExp, value: string) {
  const field = dialog.getByRole("textbox", { name: label });
  await userEvent.clear(field);
  await userEvent.type(field, value);
  await userEvent.tab();
}

const meta = {
  title: "Operations/Operators/Rotations/Add leg",
  component: AddLegModal,
  args: {
    airports: fleetAirports,
    defaultDepartureId: newYork.id,
    onAdd: fn(async () => true),
    onClose: fn(),
  },
  argTypes: {
    airports: { control: false },
    onAdd: { control: false },
    onClose: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Add new on the Legs card of a draft rotation's page, for Operations. A leg is a flight number, its departure and arrival airports and its off-block and on-block times in UTC. The departure starts at the airport the last leg arrives at, so the chain continues, and both times start at the current minute.",
      },
    },
  },
} satisfies Meta<typeof AddLegModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AddingTheNextLeg: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The draft's last leg arrives at JFK, so the new leg departs there. Operations add AA4914 back to Boston, 18:00 to 19:20 UTC.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add leg");
    await expect(dialog.getByText("New York JFK")).toBeInTheDocument();

    await userEvent.type(dialog.getByRole("textbox", { name: /^Flight number/ }), "AA4914");
    await chooseArrival(dialog, "BOS", /Boston Logan Intl/);
    await setTime(dialog, /^Off-block time/, "16-12-2026 18:00");
    await setTime(dialog, /^On-block time/, "16-12-2026 19:20");
    await userEvent.click(dialog.getByRole("button", { name: /^Add leg/ }));

    await waitFor(() =>
      expect(args.onAdd).toHaveBeenCalledWith({
        flightNumber: "AA4914",
        departureId: newYork.id,
        arrivalId: boston.id,
        offBlockTime: new Date("2026-12-16T18:00:00.000Z"),
        onBlockTime: new Date("2026-12-16T19:20:00.000Z"),
      }),
    );
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
};

export const AddingWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story: "A routine confirm, so ⌘↵ (Ctrl↵ off Apple devices) adds the leg.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add leg");
    await chooseArrival(dialog, "BOS", /Boston Logan Intl/);
    await userEvent.type(dialog.getByRole("textbox", { name: /^Flight number/ }), "AA4914");
    await pressConfirmShortcut(canvasElement);

    await waitFor(() =>
      expect(args.onAdd).toHaveBeenCalledWith(
        expect.objectContaining({ flightNumber: "AA4914", departureId: newYork.id, arrivalId: boston.id }),
      ),
    );
  },
};

export const FirstLeg: Story = {
  args: { defaultDepartureId: "" },
  parameters: {
    docs: {
      description: {
        story:
          "The draft has no legs yet, so no departure is chosen. Saving with only a flight number asks for both airports and adds nothing.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add leg");
    await expect(dialog.getByRole("combobox", { name: /^Departure/ })).toHaveValue("");

    await userEvent.type(dialog.getByRole("textbox", { name: /^Flight number/ }), "AA4912");
    await userEvent.click(dialog.getByRole("button", { name: /^Add leg/ }));

    await waitFor(() => expect(dialog.getByText("Departure airport is required")).toBeVisible());
    await expect(dialog.getByText("Arrival airport is required")).toBeVisible();
    await expect(args.onAdd).not.toHaveBeenCalled();
  },
};

export const ArrivalMustDiffer: Story = {
  parameters: {
    docs: {
      description: {
        story: "The arrival picked is the departure airport, so the form says a leg has to go somewhere.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add leg");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Flight number/ }), "AA4914");
    await chooseArrival(dialog, "JFK", /New York JFK/);
    await userEvent.click(dialog.getByRole("button", { name: /^Add leg/ }));

    await waitFor(() => expect(dialog.getByText("Arrival must differ from departure")).toBeVisible());
    await expect(args.onAdd).not.toHaveBeenCalled();
  },
};

export const OnBlockBeforeOffBlock: Story = {
  parameters: {
    docs: {
      description: { story: "The on-block time is earlier than the off-block time, so the leg isn't added." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add leg");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Flight number/ }), "AA4914");
    await chooseArrival(dialog, "BOS", /Boston Logan Intl/);
    await setTime(dialog, /^Off-block time/, "16-12-2026 18:00");
    await setTime(dialog, /^On-block time/, "16-12-2026 17:20");
    await userEvent.click(dialog.getByRole("button", { name: /^Add leg/ }));

    await waitFor(() => expect(dialog.getByText("On-block must be later than off-block")).toBeVisible());
    await expect(args.onAdd).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  args: { onAdd: fn(async () => false) },
  parameters: {
    docs: {
      description: {
        story:
          "The API refused the leg, for example because it overlaps another one. The page's toast says why and the dialog stays open with the leg as typed.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add leg");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Flight number/ }), "AA4914");
    await chooseArrival(dialog, "BOS", /Boston Logan Intl/);
    await userEvent.click(dialog.getByRole("button", { name: /^Add leg/ }));

    await waitFor(() => expect(args.onAdd).toHaveBeenCalled());
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(dialog.getByRole("textbox", { name: /^Flight number/ })).toHaveValue("AA4914");
  },
};

export const NotNow: Story = {
  parameters: {
    docs: {
      description: { story: "Operations changed their mind: Cancel and Escape both close it without adding a leg." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add leg");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.onClose).toHaveBeenCalledTimes(2);
    await expect(args.onAdd).not.toHaveBeenCalled();
  },
};
