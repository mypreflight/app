import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { EditTerminalModal } from "~/features/terminal/components/EditTerminalModal";
import { frankfurt, frankfurtTerminal } from "../../../fixtures/frankfurt";
import { withApi } from "../../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../../support/modal";

const saved = fn(async () => frankfurtTerminal);
const refused = fn(async () => {
  throw {
    statusCode: 400,
    message: "Bad Request",
    violations: { shortName: ["Terminal T1 already exists at this airport."] },
  };
});
const unanswered = fn(() => new Promise<never>(() => {}));

const meta = {
  title: "Operations/Airports/Terminals/Edit terminal",
  component: EditTerminalModal,
  decorators: [withApi({ terminalService: { update: saved } })],
  args: {
    airport: frankfurt,
    terminal: frankfurtTerminal,
    close: fn(),
  },
  argTypes: {
    airport: { control: false },
    terminal: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from a terminal's edit link on an airport's Terminals page, for Operations. It holds the terminal's short and full name, the average taxi time from it, the operators that use it, the briefing notes crews read and its footprint on the map, and saves them all at once. Operator codes can be typed in any case, separated by commas or spaces; they're saved in capitals, each once.",
      },
    },
  },
} satisfies Meta<typeof EditTerminalModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Saving: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "United moves into T1 beside Lufthansa and LOT, and the taxi time grows to 14 minutes. The codes are typed loosely and saved as DLH, LOT and UAL.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit terminal T1");
    await expect(dialog.getByRole("textbox", { name: /Short name/ })).toHaveValue("T1");
    await expect(dialog.getByRole("textbox", { name: /Full name/ })).toHaveValue("Terminal 1");
    await expect(dialog.getByRole("textbox", { name: /Operator ICAO codes/ })).toHaveValue("DLH, LOT");

    const taxiTime = dialog.getByRole("spinbutton", { name: /Average taxi time/ });
    await userEvent.clear(taxiTime);
    await userEvent.type(taxiTime, "14");
    const operators = dialog.getByRole("textbox", { name: /Operator ICAO codes/ });
    await userEvent.clear(operators);
    await userEvent.type(operators, "dlh lot, ual DLH");
    await userEvent.type(dialog.getByRole("textbox", { name: /Briefing notes/ }), "Pier Z serves the A380.");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(frankfurt.id, frankfurtTerminal.id, {
        shortName: "T1",
        fullName: "Terminal 1",
        averageTaxiTime: 14,
        operatorCodes: ["DLH", "LOT", "UAL"],
        text: "Pier Z serves the A380.",
        shape: frankfurtTerminal.shape,
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const SavingWithTheKeyboard: Story = {
  parameters: {
    docs: { description: { story: "A routine save also takes ⌘↵ (Ctrl↵ off Apple devices)." } },
  },
  play: async ({ canvasElement }) => {
    const _dialog = await openedDialog(canvasElement, "Edit terminal T1");
    await pressConfirmShortcut(canvasElement);

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(
        frankfurt.id,
        frankfurtTerminal.id,
        expect.objectContaining({ shortName: "T1", averageTaxiTime: 12, operatorCodes: ["DLH", "LOT"] }),
      ),
    );
  },
};

export const Invalid: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The short name was cleared and an operator was typed by name instead of its code, so the form says what's wrong under each field and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit terminal T1");
    await userEvent.clear(dialog.getByRole("textbox", { name: /Short name/ }));
    await userEvent.type(dialog.getByRole("textbox", { name: /Operator ICAO codes/ }), ", LUFTHANSA");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByText("Short name is required")).toBeVisible());
    await expect(dialog.getByText("Each code must be 2–4 letters or digits")).toBeVisible();
    await expect(saved).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  decorators: [withApi({ terminalService: { update: refused } })],
  parameters: {
    docs: {
      description: { story: "The API refused the short name, so the dialog stays open and says why under the field." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit terminal T1");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByText("Terminal T1 already exists at this airport.")).toBeVisible());
    await expect(refused).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const WaitingForTheApi: Story = {
  decorators: [withApi({ terminalService: { update: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered the save yet, so the button reads Saving… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit terminal T1");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(
      frankfurt.id,
      frankfurtTerminal.id,
      expect.objectContaining({ shortName: "T1" }),
    );
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: { description: { story: "Cancel and Escape both close it and leave the terminal as it was." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Edit terminal T1");
    await userEvent.type(dialog.getByRole("textbox", { name: /Full name/ }), "X");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(saved).not.toHaveBeenCalled();
  },
};
