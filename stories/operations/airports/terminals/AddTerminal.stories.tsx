import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { CreateTerminalModal } from "~/features/terminal/components/CreateTerminalModal";
import type { Terminal } from "~/features/terminal/model/terminal.model";
import { frankfurt } from "../../../fixtures/frankfurt";
import { withApi } from "../../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../../support/modal";

const terminal3: Terminal = {
  id: "8f0d5a3e-6c71-4b2a-9e4d-1a7c3b5e9f20",
  airportId: frankfurt.id,
  shortName: "T3",
  fullName: "Terminal 3",
  averageTaxiTime: 10,
  operatorCodes: ["CFG"],
  text: null,
  shape: null,
};

const created = fn(async () => terminal3);
const refused = fn(async () => {
  throw {
    statusCode: 400,
    message: "Bad Request",
    violations: { shortName: ["Terminal T3 already exists at this airport."] },
  };
});
const unanswered = fn(() => new Promise<never>(() => {}));

async function fillTerminal3(dialog: Awaited<ReturnType<typeof openedDialog>>) {
  await userEvent.type(dialog.getByRole("textbox", { name: /Short name/ }), "T3");
  await userEvent.type(dialog.getByRole("textbox", { name: /Full name/ }), "Terminal 3");
  await userEvent.type(dialog.getByRole("spinbutton", { name: /Average taxi time/ }), "10");
}

const meta = {
  title: "Operations/Airports/Terminals/Add terminal",
  component: CreateTerminalModal,
  decorators: [withApi({ terminalService: { createNew: created } })],
  args: {
    airport: frankfurt,
    close: fn(),
  },
  argTypes: {
    airport: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Add terminal on an airport's Terminals page, for Operations. A terminal needs a short name, a full name and the average taxi time from it; the operators that use it, briefing notes for crews and its footprint on the map are optional. Stands and gates can only be added once the airport has a terminal.",
      },
    },
  },
} satisfies Meta<typeof CreateTerminalModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Creating: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations add Frankfurt's Terminal 3 with a 10-minute taxi time and Condor as its operator, without a footprint yet.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add terminal");
    await expect(dialog.getByText("Footprint")).toBeInTheDocument();

    await fillTerminal3(dialog);
    await userEvent.type(dialog.getByRole("textbox", { name: /Operator ICAO codes/ }), "cfg");
    await userEvent.click(dialog.getByRole("button", { name: /Create terminal/ }));

    await waitFor(() =>
      expect(created).toHaveBeenCalledWith(frankfurt.id, {
        shortName: "T3",
        fullName: "Terminal 3",
        averageTaxiTime: 10,
        operatorCodes: ["CFG"],
        text: null,
        shape: null,
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const CreatingWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: { story: "A routine create also takes ⌘↵ (Ctrl↵ off Apple devices)." },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Add terminal");
    await fillTerminal3(dialog);
    await pressConfirmShortcut(canvasElement);

    await waitFor(() =>
      expect(created).toHaveBeenCalledWith(
        frankfurt.id,
        expect.objectContaining({ shortName: "T3", averageTaxiTime: 10, operatorCodes: [] }),
      ),
    );
  },
};

export const RequiredFields: Story = {
  parameters: {
    docs: {
      description: {
        story: "Create was pressed on an empty form, so each required field says so and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add terminal");
    await userEvent.click(dialog.getByRole("button", { name: /Create terminal/ }));

    await waitFor(() => expect(dialog.getByText("Short name is required")).toBeVisible());
    await expect(dialog.getByText("Full name is required")).toBeVisible();
    await expect(dialog.getByText("Average taxi time is required")).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: /Short name/ })).toHaveFocus();
    await expect(created).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  decorators: [withApi({ terminalService: { createNew: refused } })],
  parameters: {
    docs: {
      description: {
        story: "The airport already has a T3, so the API refuses and the dialog says why under the short name.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add terminal");
    await fillTerminal3(dialog);
    await userEvent.click(dialog.getByRole("button", { name: /Create terminal/ }));

    await waitFor(() => expect(dialog.getByText("Terminal T3 already exists at this airport.")).toBeVisible());
    await expect(refused).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const WaitingForTheApi: Story = {
  decorators: [withApi({ terminalService: { createNew: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered yet, so the button reads Saving… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add terminal");
    await fillTerminal3(dialog);
    await userEvent.click(dialog.getByRole("button", { name: /Create terminal/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(frankfurt.id, expect.objectContaining({ shortName: "T3" }));
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: { description: { story: "Cancel and Escape both close it without creating anything." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Add terminal");
    await userEvent.type(dialog.getByRole("textbox", { name: /Short name/ }), "T3");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(created).not.toHaveBeenCalled();
  },
};
