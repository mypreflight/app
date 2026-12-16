import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { Continent } from "~/features/airport/model/airport.model";
import { CreateOperatorModal } from "~/features/operator/components/Forms/CreateOperatorModal";
import { OperatorServiceType, OperatorType } from "~/features/operator/model/operator.model";
import { lufthansa } from "../../fixtures/operators";
import { withApi } from "../../support/api";
import { openedDialog, pressConfirmShortcut } from "../../support/modal";

type Dialog = Awaited<ReturnType<typeof openedDialog>>;

const created = fn(async () => lufthansa);
const refused = fn(async () => {
  throw {
    statusCode: 400,
    message: "Bad Request",
    violations: { icaoCode: ["Operator DLH already exists."] },
  };
});
const unanswered = fn(() => new Promise<never>(() => {}));

async function fillLufthansa(dialog: Dialog) {
  await userEvent.type(dialog.getByRole("textbox", { name: /^ICAO code/ }), "DLH");
  await userEvent.type(dialog.getByRole("textbox", { name: /^IATA code/ }), "LH");
  await userEvent.type(dialog.getByRole("textbox", { name: /Short name/ }), "Lufthansa");
  await userEvent.type(dialog.getByRole("textbox", { name: /Callsign/ }), "LUFTHANSA");
  await userEvent.type(dialog.getByRole("textbox", { name: /Full name/ }), "Deutsche Lufthansa AG");
}

const meta = {
  title: "Operations/Operators/Create operator",
  component: CreateOperatorModal,
  decorators: [withApi({ operatorService: { createNew: created } })],
  args: {
    close: fn(),
    onCreated: fn(async () => {}),
  },
  argTypes: {
    close: { control: false },
    onCreated: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Create new on the Operators page, for Operations. An operator needs its ICAO and IATA codes, a short and a full name, its callsign, what kind of operator it is, whether it flies passengers, cargo or both, its home continent and the average age of its fleet; its hubs, logo and background are optional. Once the API answers, the list reloads and the dialog closes.",
      },
    },
  },
} satisfies Meta<typeof CreateOperatorModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Creating: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations add Lufthansa, a legacy carrier flying passengers and cargo from Frankfurt and Munich with a fleet 14.2 years old on average.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create operator");
    await fillLufthansa(dialog);
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Service type/ }), OperatorServiceType.Both);
    const fleetAge = dialog.getByRole("spinbutton", { name: /Average fleet age/ });
    await userEvent.clear(fleetAge);
    await userEvent.type(fleetAge, "14.2");
    await userEvent.type(dialog.getByRole("textbox", { name: /Hubs/ }), "FRA, MUC");
    await userEvent.type(dialog.getByRole("textbox", { name: /Logo URL/ }), lufthansa.logoUrl ?? "");
    await userEvent.click(dialog.getByRole("button", { name: /Create operator/ }));

    await waitFor(() =>
      expect(created).toHaveBeenCalledWith({
        icaoCode: "DLH",
        iataCode: "LH",
        shortName: "Lufthansa",
        fullName: "Deutsche Lufthansa AG",
        callsign: "LUFTHANSA",
        avgFleetAge: 14.2,
        logoUrl: lufthansa.logoUrl,
        backgroundUrl: null,
        type: OperatorType.Legacy,
        serviceType: OperatorServiceType.Both,
        continent: Continent.Europe,
        hubs: ["FRA", "MUC"],
      }),
    );
    await waitFor(() => expect(args.onCreated).toHaveBeenCalledWith(lufthansa));
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const CreatingWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A routine create also takes ⌘↵ (Ctrl↵ off Apple devices). Left as they opened, the operator is a legacy passenger carrier in Europe with a fleet 5 years old and no hubs.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create operator");
    await fillLufthansa(dialog);
    await pressConfirmShortcut(canvasElement);

    await waitFor(() =>
      expect(created).toHaveBeenCalledWith(
        expect.objectContaining({
          icaoCode: "DLH",
          avgFleetAge: 5,
          type: OperatorType.Legacy,
          serviceType: OperatorServiceType.Passenger,
          hubs: [],
          logoUrl: null,
        }),
      ),
    );
    await waitFor(() => expect(args.onCreated).toHaveBeenCalled());
  },
};

export const Invalid: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The IATA code is too long, the hubs are separated by spaces rather than commas and the logo isn't a link, so the form says so under each field and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create operator");
    await fillLufthansa(dialog);
    const iataCode = dialog.getByRole("textbox", { name: /^IATA code/ });
    await userEvent.clear(iataCode);
    await userEvent.type(iataCode, "LHA");
    await userEvent.type(dialog.getByRole("textbox", { name: /Hubs/ }), "FRA MUC");
    await userEvent.type(dialog.getByRole("textbox", { name: /Logo URL/ }), "lufthansa.png");
    await userEvent.click(dialog.getByRole("button", { name: /Create operator/ }));

    await waitFor(() =>
      expect(dialog.getByText("IATA code must be exactly 2 uppercase letters or digits")).toBeVisible(),
    );
    await expect(dialog.getByText("Hubs must be comma-separated 3-letter IATA codes")).toBeVisible();
    await expect(dialog.getByText("Must be a valid URL")).toBeVisible();
    await expect(dialog.getByRole("textbox", { name: /^IATA code/ })).toHaveFocus();
    await expect(created).not.toHaveBeenCalled();
    await expect(args.onCreated).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  decorators: [withApi({ operatorService: { createNew: refused } })],
  parameters: {
    docs: {
      description: {
        story: "Lufthansa is already in the list, so the API refuses and the dialog says why under the ICAO code.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create operator");
    await fillLufthansa(dialog);
    await userEvent.click(dialog.getByRole("button", { name: /Create operator/ }));

    await waitFor(() => expect(dialog.getByText("Operator DLH already exists.")).toBeVisible());
    await expect(refused).toHaveBeenCalled();
    await expect(args.onCreated).not.toHaveBeenCalled();
  },
};

export const WaitingForTheApi: Story = {
  decorators: [withApi({ operatorService: { createNew: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered yet, so the button reads Saving… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create operator");
    await fillLufthansa(dialog);
    await userEvent.click(dialog.getByRole("button", { name: /Create operator/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(expect.objectContaining({ icaoCode: "DLH" }));
    await expect(args.onCreated).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: { description: { story: "Cancel and Escape both close it without creating anything." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Create operator");
    await userEvent.type(dialog.getByRole("textbox", { name: /^ICAO code/ }), "DLH");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(created).not.toHaveBeenCalled();
  },
};
