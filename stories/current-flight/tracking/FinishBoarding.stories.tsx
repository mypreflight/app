import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { CabinClass } from "~/features/cabin-layout/model/cabinLayout.model";
import { UpdateFinalLoadsheetModal } from "~/features/flight/components/Modal/UpdateFinalLoadsheetModal";
import { UserRole } from "~/features/user/model/user.model";
import {
  aa2021Notoc,
  boardingFlight,
  CAPTAIN,
  finishBoardingApi,
  freighterLoadsheet,
  loadingFreighter,
  loadsheetAsIssued,
  loadsheetWithoutCabinSplit,
  operationsLoadsheet,
  smallerNatSeatMap,
} from "../../fixtures/tracking";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { openedDialog } from "../../support/modal";

type Dialog = ReturnType<typeof within>;

const CROSSCHECK = /numbers above are crosschecked/;

async function crosscheck(dialog: Dialog, step: string) {
  await waitFor(() => expect(dialog.getByRole("heading", { name: step })).toBeInTheDocument());
  await userEvent.click(dialog.getByRole("checkbox", { name: CROSSCHECK }));
}

async function crosscheckFuelAndNotoc(dialog: Dialog) {
  await userEvent.click(dialog.getByRole("button", { name: "Continue" }));
  await crosscheck(dialog, "Confirm final fuel");
  await userEvent.click(dialog.getByRole("button", { name: "Continue" }));
  await crosscheck(dialog, "Confirm notification to captain");
}

const meta = {
  title: "Current flight/Tracking/Finish boarding",
  component: UpdateFinalLoadsheetModal,
  decorators: [withApi(finishBoardingApi()), signedInAs(UserRole.CabinCrew, CAPTAIN.id)],
  args: {
    flight: boardingFlight(),
    preliminary: operationsLoadsheet,
    update: fn(),
    cancel: fn(),
  },
  argTypes: {
    flight: { control: false },
    preliminary: { control: false },
    update: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Finish boarding, or Finish loading on a freighter, the Tracking page's next step while boarding is in
progress, for the captain. It first shows the latest loadsheet Operations issued, then walks the captain through
payload, final fuel and the notification to captain, each crosschecked before the next.

- **Accept** shows each figure as issued and locked. Boarding finishes with no loadsheet in the request, so the API
  marks that revision final, issued by whoever issued it.
- **Edit** opens the same figures to change, with what changed since that revision listed above them. What the captain
  confirms is sent as the final loadsheet, a new revision issued by the captain.

Accept stays off while the loadsheet plans more passengers than the cabin the manifest is drawn on has seats, in all or
in one cabin, and the captain edits it instead, seating the passengers cabin by cabin. A flight without a preliminary
loadsheet opens straight on the form.
`,
      },
    },
  },
} satisfies Meta<typeof UpdateFinalLoadsheetModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AcceptingTheLoadsheet: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations issued revision 3 for LH82 and it matches what was loaded. The captain accepts it and crosschecks the three steps with every figure locked, and boarding finishes with no loadsheet in the request.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const review = await openedDialog(canvasElement, "Final loadsheet");
    await expect(review.getByText(/Operations issued this loadsheet/)).toHaveTextContent(
      "Operations issued this loadsheet as the final one for LH82. Accept it if it matches what you loaded, or edit it.",
    );
    await userEvent.click(review.getByRole("button", { name: "Accept" }));

    const dialog = await openedDialog(canvasElement, "Confirm payload");
    await expect(await dialog.findByText("80 seats")).toBeInTheDocument();
    await expect(dialog.getByText("Step 1 of 3")).toBeInTheDocument();
    await expect(dialog.getByText("Matches the preliminary loadsheet.")).toBeInTheDocument();
    await expect(dialog.getByRole("spinbutton", { name: "Business" })).toBeDisabled();
    await expect(dialog.getByRole("spinbutton", { name: /^Cargo/ })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: "Continue" })).toBeDisabled();

    await crosscheck(dialog, "Confirm payload");
    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(dialog.getByRole("heading", { name: "Confirm final fuel" })).toBeInTheDocument());
    await expect(dialog.getByRole("spinbutton", { name: /^Trip/ })).toBeDisabled();
    await crosscheck(dialog, "Confirm final fuel");
    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));

    await crosscheck(dialog, "Confirm notification to captain");
    await expect(dialog.getByText("D-AIMK")).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("button", { name: "Finish boarding LH82" }));

    await waitFor(() => expect(args.update).toHaveBeenCalledWith(null));
    await expect(args.update).toHaveBeenCalledTimes(1);
  },
};

export const EditingTheLoadsheet: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "400 kg of cargo stayed behind. The captain edits the loadsheet, takes the cargo, payload and zero-fuel weight down by 0.4 t each, sees the changes listed against revision 3, crosschecks the three steps and finishes boarding with ⌘↵ (Ctrl↵ off Apple devices). The whole loadsheet goes out as the final one.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const review = await openedDialog(canvasElement, "Final loadsheet");
    await userEvent.click(review.getByRole("button", { name: "Edit" }));

    const dialog = await openedDialog(canvasElement, "Confirm payload");
    await dialog.findByText("80 seats");
    await expect(dialog.getByText("Matches the preliminary loadsheet.")).toBeInTheDocument();

    const figures: [RegExp, string][] = [
      [/^Cargo/, "7.604"],
      [/^Payload/, "35.444"],
      [/^Zero-fuel weight/, "204.035"],
    ];
    for (const [name, tonnes] of figures) {
      const field = dialog.getByRole("spinbutton", { name });
      await userEvent.clear(field);
      await userEvent.type(field, tonnes);
    }

    const changes = dialog.getByText("Since the preliminary loadsheet").parentElement as HTMLElement;
    await expect(within(changes).getByText("Cargo").parentElement).toHaveTextContent("Cargo8.00to7.60−0.40 t");
    await expect(within(changes).getByText("Payload").parentElement).toHaveTextContent("Payload35.84to35.44−0.40 t");

    await crosscheck(dialog, "Confirm payload");
    await expect(dialog.getByRole("spinbutton", { name: /^Cargo/ })).toBeDisabled();
    await crosscheckFuelAndNotoc(dialog);
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() =>
      expect(args.update).toHaveBeenCalledWith(
        loadsheetAsIssued({ cargo: 7.604, payload: 35.444, zeroFuelWeight: 204.035 }),
      ),
    );
  },
};

export const AcceptingALoadsheetWithoutCabinSplit: Story = {
  args: { preliminary: loadsheetWithoutCabinSplit },
  parameters: {
    docs: {
      description: {
        story:
          "Revision 3 plans 348 passengers with no cabin split. The captain accepts it: the cabins stay empty, the total reads the loadsheet's 348 against the 364 seats, and boarding finishes with no loadsheet in the request, so the API seats them.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const review = await openedDialog(canvasElement, "Final loadsheet");
    await waitFor(() => expect(review.getByRole("button", { name: "Accept" })).toBeEnabled());
    await userEvent.click(review.getByRole("button", { name: "Accept" }));

    const dialog = await openedDialog(canvasElement, "Confirm payload");
    await expect(await dialog.findByRole("spinbutton", { name: "Business" })).toHaveValue(null);
    await expect(dialog.getByRole("textbox", { name: "Total passengers" })).toHaveValue("348");
    await expect(dialog.getByText(/load factor/)).toHaveTextContent("of 364 seats · 96% load factor");

    await crosscheck(dialog, "Confirm payload");
    await crosscheckFuelAndNotoc(dialog);
    await userEvent.click(dialog.getByRole("button", { name: "Finish boarding LH82" }));

    await waitFor(() => expect(args.update).toHaveBeenCalledWith(null));
  },
};

export const EditingALoadsheetWithoutCabinSplit: Story = {
  args: { preliminary: loadsheetWithoutCabinSplit },
  parameters: {
    docs: {
      description: {
        story:
          "Revision 3 plans 348 passengers with no cabin split, and the captain edits it. The form keeps the 348 with the cabins empty, nothing has changed since the preliminary, and the final goes out with 348 passengers and no split.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const review = await openedDialog(canvasElement, "Final loadsheet");
    await userEvent.click(review.getByRole("button", { name: "Edit" }));

    const dialog = await openedDialog(canvasElement, "Confirm payload");
    await expect(await dialog.findByRole("spinbutton", { name: "Business" })).toHaveValue(null);
    await expect(dialog.getByRole("textbox", { name: "Total passengers" })).toHaveValue("348");
    await expect(dialog.getByText("Matches the preliminary loadsheet.")).toBeInTheDocument();

    await crosscheck(dialog, "Confirm payload");
    await crosscheckFuelAndNotoc(dialog);
    await userEvent.click(dialog.getByRole("button", { name: "Finish boarding LH82" }));

    await waitFor(() => expect(args.update).toHaveBeenCalledWith(loadsheetAsIssued({ passengersByCabin: undefined })));
  },
};

export const MorePassengersThanSeats: Story = {
  decorators: [withApi(finishBoardingApi(smallerNatSeatMap))],
  parameters: {
    docs: {
      description: {
        story:
          "Operations regenerated the manifest against a 300-seat cabin, but revision 3 still plans 348 passengers. Accept turns off once the cabin has loaded, so the captain edits it: the form opens on the two cabins of the new layout, empty, with the total capped at the 300 seats, the captain seats 48 in business and 252 in economy, and the final carries 300 passengers with the weights as planned.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const review = await openedDialog(canvasElement, "Final loadsheet");

    await waitFor(() => expect(review.getByRole("button", { name: /Accept/ })).toBeDisabled());
    await expect(review.getByText(/the cabin has/)).toHaveTextContent(
      "The loadsheet plans 348 passengers and the cabin has 300 seats. Edit it to finish boarding.",
    );
    await userEvent.click(review.getByRole("button", { name: "Edit" }));

    const dialog = await openedDialog(canvasElement, "Confirm payload");
    await expect(dialog.getByText("48 seats")).toBeInTheDocument();
    await expect(dialog.queryByRole("spinbutton", { name: "First" })).toBeNull();
    await expect(dialog.getByRole("spinbutton", { name: "Business" })).toHaveValue(null);
    await expect(dialog.getByRole("textbox", { name: "Total passengers" })).toHaveValue("300");

    await userEvent.type(dialog.getByRole("spinbutton", { name: "Business" }), "48");
    await userEvent.type(dialog.getByRole("spinbutton", { name: "Economy" }), "252");
    await waitFor(() => expect(dialog.getByRole("textbox", { name: "Total passengers" })).toHaveValue("300"));
    await expect(dialog.getByText(/load factor/)).toHaveTextContent("of 300 seats · 100% load factor");

    await crosscheck(dialog, "Confirm payload");
    await crosscheckFuelAndNotoc(dialog);
    await userEvent.click(dialog.getByRole("button", { name: "Finish boarding LH82" }));

    await waitFor(() =>
      expect(args.update).toHaveBeenCalledWith(
        loadsheetAsIssued({
          passengers: 300,
          passengersByCabin: { [CabinClass.Business]: 48, [CabinClass.Economy]: 252 },
        }),
      ),
    );
  },
};

export const BackToTheLoadsheet: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The captain pressed Accept, then wants another look: Back on the first step returns to the loadsheet, and Cancel there closes without finishing boarding.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const review = await openedDialog(canvasElement, "Final loadsheet");
    await userEvent.click(review.getByRole("button", { name: "Accept" }));

    const dialog = await openedDialog(canvasElement, "Confirm payload");
    await userEvent.click(dialog.getByRole("button", { name: "Back" }));

    const again = await openedDialog(canvasElement, "Final loadsheet");
    await expect(args.cancel).not.toHaveBeenCalled();
    await userEvent.click(again.getByRole("button", { name: /^Cancel/ }));

    await expect(args.cancel).toHaveBeenCalledTimes(1);
    await expect(args.update).not.toHaveBeenCalled();
  },
};

export const WithoutPreliminaryLoadsheet: Story = {
  args: { preliminary: null },
  parameters: {
    docs: {
      description: {
        story:
          "Nobody issued a loadsheet for the flight, so there is nothing to accept: the dialog opens straight on the empty form, and Cancel and Escape close it.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Confirm payload");
    await expect(dialog.queryByText("Since the preliminary loadsheet")).toBeNull();
    await expect(dialog.getByRole("spinbutton", { name: /^Pilots/ })).toHaveValue(0);

    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.update).not.toHaveBeenCalled();
  },
};

export const FinishingLoadingAFreighter: Story = {
  decorators: [withApi({ ...finishBoardingApi(), notocService: { fetchByFlightId: async () => aa2021Notoc } })],
  args: { flight: loadingFreighter(), preliminary: freighterLoadsheet },
  parameters: {
    docs: {
      description: {
        story:
          "AA2021 is a freighter, so the step reads Finish loading, the payload asks for supernumeraries, and the notification to captain lists the dangerous goods aboard.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const review = await openedDialog(canvasElement, "Final loadsheet");
    await userEvent.click(review.getByRole("button", { name: "Accept" }));

    const dialog = await openedDialog(canvasElement, "Confirm payload");
    await expect(dialog.getByRole("spinbutton", { name: /^Supernumeraries/ })).toHaveValue(1);

    await crosscheck(dialog, "Confirm payload");
    await crosscheckFuelAndNotoc(dialog);
    await expect(dialog.getByRole("button", { name: /^Dangerous goods/i })).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("button", { name: "Finish loading AA2021" }));

    await waitFor(() => expect(args.update).toHaveBeenCalledWith(null));
  },
};
