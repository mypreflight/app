import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { Continent } from "~/features/airport/model/airport.model";
import { UpdateOperatorModal } from "~/features/operator/components/Forms/UpdateOperatorModal";
import { OperatorServiceType, OperatorType } from "~/features/operator/model/operator.model";
import { lufthansa } from "../../fixtures/operators";
import { withApi } from "../../support/api";
import { openedDialog } from "../../support/modal";

const saved = fn(async () => lufthansa);
const refused = fn(async () => {
  throw {
    statusCode: 400,
    message: "Bad Request",
    violations: { iataCode: ["IATA code LH is already used by another operator."] },
  };
});
const unanswered = fn(() => new Promise<never>(() => {}));

const meta = {
  title: "Operations/Operators/Update operator",
  component: UpdateOperatorModal,
  decorators: [withApi({ operatorService: { update: saved } })],
  args: {
    operator: lufthansa,
    close: fn(),
  },
  argTypes: {
    operator: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Edit operator in the header of an operator's pages, for Operations. It holds the same fields as Create operator, filled in from the operator, and saves them all at once. The page reloads the operator before the dialog closes, so the header shows what was saved.",
      },
    },
  },
} satisfies Meta<typeof UpdateOperatorModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Saving: Story = {
  parameters: {
    docs: {
      description: {
        story: "Lufthansa adds Berlin as a hub and its fleet ages to 14.6 years on average.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update operator");
    await expect(dialog.getByRole("textbox", { name: /^ICAO code/ })).toHaveValue("DLH");
    await expect(dialog.getByRole("combobox", { name: /Service type/ })).toHaveValue(OperatorServiceType.Both);

    const hubs = dialog.getByRole("textbox", { name: /Hubs/ });
    await expect(hubs).toHaveValue("FRA, MUC");
    await userEvent.type(hubs, ", BER");
    const fleetAge = dialog.getByRole("spinbutton", { name: /Average fleet age/ });
    await userEvent.clear(fleetAge);
    await userEvent.type(fleetAge, "14.6");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(lufthansa.id, {
        icaoCode: "DLH",
        iataCode: "LH",
        shortName: "Lufthansa",
        fullName: "Deutsche Lufthansa AG",
        callsign: "LUFTHANSA",
        avgFleetAge: 14.6,
        logoUrl: lufthansa.logoUrl,
        backgroundUrl: null,
        type: OperatorType.Legacy,
        serviceType: OperatorServiceType.Both,
        continent: Continent.Europe,
        hubs: ["FRA", "MUC", "BER"],
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const SavingWithTheKeyboard: Story = {
  parameters: {
    docs: { description: { story: "A routine save also takes ⌘↵ (Ctrl↵ off Apple devices) from any field." } },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Update operator");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /Operator type/ }), OperatorType.Charter);
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() =>
      expect(saved).toHaveBeenCalledWith(
        lufthansa.id,
        expect.objectContaining({ icaoCode: "DLH", type: OperatorType.Charter }),
      ),
    );
  },
};

export const Invalid: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The callsign was cleared and the fleet age is negative, so the form says so under each field and nothing is sent.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update operator");
    await userEvent.clear(dialog.getByRole("textbox", { name: /Callsign/ }));
    const fleetAge = dialog.getByRole("spinbutton", { name: /Average fleet age/ });
    await userEvent.clear(fleetAge);
    await userEvent.type(fleetAge, "-1");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByText("Callsign is required")).toBeVisible());
    await expect(dialog.getByText("Average fleet age cannot be negative")).toBeVisible();
    await expect(saved).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  decorators: [withApi({ operatorService: { update: refused } })],
  parameters: {
    docs: {
      description: { story: "The API refused the IATA code, so the dialog stays open and says why under the field." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update operator");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByText("IATA code LH is already used by another operator.")).toBeVisible());
    await expect(refused).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const WaitingForTheApi: Story = {
  decorators: [withApi({ operatorService: { update: unanswered } })],
  parameters: {
    docs: {
      description: {
        story:
          "The API hasn't answered the save yet, so the button reads Saving… and neither it nor Cancel can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update operator");
    await userEvent.click(dialog.getByRole("button", { name: /Save changes/ }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(unanswered).toHaveBeenCalledWith(lufthansa.id, expect.objectContaining({ icaoCode: "DLH" }));
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Cancelling: Story = {
  parameters: {
    docs: { description: { story: "Cancel and Escape both close it and leave the operator as it was." } },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Update operator");
    await userEvent.type(dialog.getByRole("textbox", { name: /Short name/ }), " Cargo");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(saved).not.toHaveBeenCalled();
  },
};
