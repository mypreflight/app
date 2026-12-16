import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { CabinClass } from "~/features/cabin-layout/model/cabinLayout.model";
import { FlightServiceType, FlightStatus } from "~/features/flight";
import { LoadsheetFormModal } from "~/features/flight/components/Modal/LoadsheetFormModal";
import type { Loadsheet } from "~/features/flight/model/flight.model";
import { EMPTY_LOADSHEET } from "~/features/flight/model/loadsheets.model";
import { NotocConfirmationStep } from "~/features/notoc/components/NotocConfirmationStep";
import { UserRole } from "~/features/user/model/user.model";
import { flightFixture } from "../../fixtures/flights";
import {
  boardingFlight,
  finishBoardingApi,
  loadsheetAsIssued,
  loadsheetWithoutCabinSplit,
  natCabin,
  operationsLoadsheet,
} from "../../fixtures/tracking";
import { withApi } from "../../support/api";
import { signedInAs } from "../../support/auth";
import { openedDialog } from "../../support/modal";

const PRELIMINARY = { load: "Plan preliminary payload", fuel: "Plan preliminary fuel", notoc: "" };
const FINAL = { load: "Confirm payload", fuel: "Confirm final fuel", notoc: "Confirm notification to captain" };
const CROSSCHECK = /numbers above are crosschecked/;
const STAMPED_AT = /^\d{2}[A-Z]{3} \d{2}:\d{2}z$/;

function flightNumber(number: string) {
  return <span className="font-mono font-bold">{number}</span>;
}

const withExtraFuel: Loadsheet = loadsheetAsIssued({
  blockFuel: 52.855,
  fuel: {
    ...(loadsheetAsIssued().fuel as NonNullable<Loadsheet["fuel"]>),
    extra: 1.2,
    block: 52.855,
    planTakeoff: 52.055,
    planLanding: 9.285,
  },
});

const freighter = flightFixture({ route: "longHaul", status: FlightStatus.CheckedIn });

const meta = {
  title: "Current flight/Tracking/Loadsheet form",
  component: LoadsheetFormModal,
  decorators: [withApi(finishBoardingApi()), signedInAs(UserRole.Operations)],
  args: {
    action: PRELIMINARY,
    serviceType: FlightServiceType.Passenger,
    formId: "updatePreliminaryLoadsheetForm",
    loadsheet: operationsLoadsheet,
    timesheet: boardingFlight(FlightStatus.CheckedIn).timesheet,
    capacity: natCabin,
    confirmLabel: "Update loadsheet for flight",
    confirmTrailing: flightNumber("LH82"),
    submit: fn(),
    cancel: fn(),
  },
  argTypes: {
    action: { control: false },
    loadsheet: { control: false },
    timesheet: { control: false },
    capacity: { control: false },
    confirmTrailing: { control: false },
    notoc: { control: false },
    initialValues: { control: false },
    reference: { control: false },
    submit: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
The loadsheet form behind two dialogs, one step at a time, each checked before the next opens.

- **Payload.** Flight crew, passengers and weights in tonnes. With a cabin layout the passengers go in per cabin, each
  with its seats, and the total, its load factor and a warning above capacity follow. A loadsheet without a cabin split
  keeps its own total until a cabin is typed. A freighter asks for supernumeraries instead. The gross takeoff weight follows from the zero-fuel weight and the block fuel.
- **Fuel.** The minimum operational fuel, the additional fuel and the aircraft's fuel performance, with the block fuel
  summed below. Trip and taxi carry the block and taxi times of the schedule.
- **Notification to captain**, at finish boarding only.

Operations open it from the flight's Loadsheet page as the preliminary loadsheet, in two steps that save at once. The
captain opens it at Finish boarding, where each step needs a crosscheck before it moves on: ticking the statement locks
the step's figures and stamps it, unticking opens them again.
`,
      },
    },
  },
} satisfies Meta<typeof LoadsheetFormModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PlanningThePreliminary: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations open LH82's preliminary loadsheet: 348 passengers across four cabins of the 364-seat A330-900. They add 1.2 t of extra fuel and save, and the loadsheet goes out with the block fuel and takeoff and landing fuel worked out again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Plan preliminary payload");
    await expect(dialog.getByText("Step 1 of 2")).toBeInTheDocument();
    await expect(dialog.getByRole("spinbutton", { name: "Business" })).toHaveValue(76);
    await expect(dialog.getByText("80 seats")).toBeInTheDocument();
    await expect(dialog.getByRole("textbox", { name: "Total passengers" })).toHaveValue("348");
    await expect(dialog.getByText(/load factor/)).toHaveTextContent("of 364 seats · 96% load factor");

    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(dialog.getByText("Step 2 of 2")).toBeInTheDocument());
    await expect(dialog.getByRole("heading", { name: "Plan preliminary fuel" })).toBeInTheDocument();
    await expect(dialog.getByRole("spinbutton", { name: /^Trip/ })).toHaveValue(42.77);

    const extra = dialog.getByRole("spinbutton", { name: /^Extra/ });
    await userEvent.clear(extra);
    await userEvent.type(extra, "1.2");
    await userEvent.click(dialog.getByRole("button", { name: "Back" }));

    await waitFor(() => expect(dialog.getByText("Step 1 of 2")).toBeInTheDocument());
    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(dialog.getByRole("spinbutton", { name: /^Extra/ })).toHaveValue(1.2));

    await userEvent.click(dialog.getByRole("button", { name: "Update loadsheet for flight LH82" }));

    await waitFor(() => expect(args.submit).toHaveBeenCalledWith(withExtraFuel));
  },
};

export const PayloadNotValid: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The payload step holds a crew without a pilot, five pilots or a cargo figure finer than a kilogram. Each field says why, and Continue stays on the step until they are right.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Plan preliminary payload");
    const pilots = dialog.getByRole("spinbutton", { name: /^Pilots/ });
    const cargo = dialog.getByRole("spinbutton", { name: /^Cargo/ });

    await userEvent.clear(pilots);
    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(dialog.getByText("Number of pilots is required")).toBeVisible());

    await userEvent.type(pilots, "5");
    await waitFor(() => expect(dialog.getByText("Maximum 4 pilots allowed")).toBeVisible());

    await userEvent.clear(cargo);
    await userEvent.type(cargo, "8.0045");
    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(dialog.getByText("Maximum 3 decimal places allowed")).toBeVisible());
    await expect(dialog.getByText("Step 1 of 2")).toBeInTheDocument();

    await userEvent.clear(pilots);
    await userEvent.type(pilots, "2");
    await userEvent.clear(cargo);
    await userEvent.type(cargo, "8.004");
    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(dialog.getByText("Step 2 of 2")).toBeInTheDocument());
    await expect(args.submit).not.toHaveBeenCalled();
  },
};

export const FuelNotValid: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Trip fuel was cleared and taxi fuel made negative, so the loadsheet isn't saved and each field says why.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Plan preliminary payload");
    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(dialog.getByText("Step 2 of 2")).toBeInTheDocument());

    await userEvent.clear(dialog.getByRole("spinbutton", { name: /^Trip/ }));
    const taxi = dialog.getByRole("spinbutton", { name: /^Taxi/ });
    await userEvent.clear(taxi);
    await userEvent.type(taxi, "-0.2");
    await userEvent.click(dialog.getByRole("button", { name: "Update loadsheet for flight LH82" }));

    await waitFor(() => expect(dialog.getByText("Trip fuel is required")).toBeVisible());
    await expect(dialog.getByText("Cannot be negative")).toBeVisible();
    await expect(args.submit).not.toHaveBeenCalled();
  },
};

export const AboveCabinCapacity: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "28 more passengers go into economy. The total follows the cabins, the load factor passes 100% and a warning names the cabin layout the seats come from.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Plan preliminary payload");
    const economy = dialog.getByRole("spinbutton", { name: "Economy" });

    await userEvent.clear(economy);
    await userEvent.type(economy, "260");

    await waitFor(() => expect(dialog.getByRole("textbox", { name: "Total passengers" })).toHaveValue("376"));
    await expect(dialog.getByText(/load factor/)).toHaveTextContent("of 364 seats · 103% load factor");
    await expect(
      dialog.getByText("Above capacity: 376 passengers in a cabin of 364 seats (lh-74h)."),
    ).toBeInTheDocument();

    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));
    await userEvent.click(await dialog.findByRole("button", { name: "Update loadsheet for flight LH82" }));

    await waitFor(() =>
      expect(args.submit).toHaveBeenCalledWith(
        expect.objectContaining({
          passengers: 376,
          passengersByCabin: {
            [CabinClass.First]: 8,
            [CabinClass.Business]: 76,
            [CabinClass.PremiumEconomy]: 32,
            [CabinClass.Economy]: 260,
          },
        }),
      ),
    );
  },
};

export const SeatingALoadsheetWithoutCabinSplit: Story = {
  args: { loadsheet: loadsheetWithoutCabinSplit },
  parameters: {
    docs: {
      description: {
        story:
          "The loadsheet plans 348 passengers with no cabin split. The cabins open empty and the total keeps the 348. Once Operations type a cabin the total follows the cabins, and clearing them all brings back the loadsheet's 348. The loadsheet goes out with the split they typed.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Plan preliminary payload");
    const total = dialog.getByRole("textbox", { name: "Total passengers" });
    await expect(dialog.getByRole("spinbutton", { name: "First" })).toHaveValue(null);
    await expect(total).toHaveValue("348");

    const first = dialog.getByRole("spinbutton", { name: "First" });
    await userEvent.type(first, "8");
    await waitFor(() => expect(total).toHaveValue("8"));
    await userEvent.clear(first);
    await waitFor(() => expect(total).toHaveValue("348"));

    const seats: [string, string][] = [
      ["First", "8"],
      ["Business", "76"],
      ["Premium economy", "32"],
      ["Economy", "232"],
    ];
    for (const [cabin, count] of seats) {
      await userEvent.type(dialog.getByRole("spinbutton", { name: cabin }), count);
    }
    await waitFor(() => expect(total).toHaveValue("348"));

    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));
    await userEvent.click(await dialog.findByRole("button", { name: "Update loadsheet for flight LH82" }));

    await waitFor(() => expect(args.submit).toHaveBeenCalledWith(loadsheetAsIssued()));
  },
};

export const FirstPreliminaryForAFreighter: Story = {
  args: {
    loadsheet: EMPTY_LOADSHEET,
    serviceType: FlightServiceType.Cargo,
    timesheet: freighter.timesheet,
    capacity: null,
    confirmTrailing: flightNumber("AA2021"),
  },
  parameters: {
    docs: {
      description: {
        story:
          "AA2021 is a freighter with no loadsheet yet. The form starts empty and asks for supernumeraries instead of passengers, with no cabin, and a crew needs at least one pilot.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const dialog = await openedDialog(canvasElement, "Plan preliminary payload");
    await expect(dialog.getByRole("spinbutton", { name: /^Supernumeraries/ })).toHaveValue(0);
    await expect(dialog.queryByRole("spinbutton", { name: /^Passengers/ })).toBeNull();
    await expect(dialog.queryByRole("textbox", { name: "Total passengers" })).toBeNull();

    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));
    await waitFor(() => expect(dialog.getByText("At least 1 pilot is required")).toBeVisible());
    await expect(dialog.getByText("Step 1 of 2")).toBeInTheDocument();
  },
};

export const CrosscheckedByTheCaptain: Story = {
  decorators: [withApi(finishBoardingApi()), signedInAs(UserRole.CabinCrew)],
  args: {
    action: FINAL,
    formId: "updateFinalLoadsheetForm",
    timesheet: boardingFlight().timesheet,
    size: "xl",
    requiresConfirmation: true,
    notoc: <NotocConfirmationStep flight={boardingFlight()} />,
    confirmLabel: "Finish boarding",
    cancelLabel: "Back",
  },
  parameters: {
    docs: {
      description: {
        story:
          "At Finish boarding the captain crosschecks each of the three steps. Continue stays off until the statement is ticked, ticking locks the figures and stamps the step Accepted with the time, and unticking opens them again. The last step is the notification to captain, and finishing boarding takes ⌘↵ (Ctrl↵ off Apple devices) once it is ticked.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Confirm payload");
    const cargo = dialog.getByRole("spinbutton", { name: /^Cargo/ });

    await expect(dialog.getByText("Step 1 of 3")).toBeInTheDocument();
    await expect(dialog.getByText(/Awaiting/)).toHaveTextContent(/commander’s acceptance/);
    await expect(dialog.getByRole("button", { name: "Continue" })).toBeDisabled();
    await expect(cargo).toBeEnabled();

    await userEvent.click(dialog.getByRole("checkbox", { name: CROSSCHECK }));
    await expect(cargo).toBeDisabled();
    await expect(dialog.getByText(STAMPED_AT)).toBeInTheDocument();
    await expect(dialog.queryByText(/Awaiting/)).toBeNull();

    await userEvent.click(dialog.getByRole("checkbox", { name: CROSSCHECK }));
    await expect(cargo).toBeEnabled();
    await expect(dialog.getByRole("button", { name: "Continue" })).toBeDisabled();

    await userEvent.click(dialog.getByRole("checkbox", { name: CROSSCHECK }));
    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));

    await waitFor(() => expect(dialog.getByRole("heading", { name: "Confirm final fuel" })).toBeInTheDocument());
    await expect(dialog.getByRole("checkbox", { name: CROSSCHECK })).not.toBeChecked();
    await userEvent.click(dialog.getByRole("checkbox", { name: CROSSCHECK }));
    await userEvent.click(dialog.getByRole("button", { name: "Continue" }));

    await waitFor(() =>
      expect(dialog.getByRole("heading", { name: "Confirm notification to captain" })).toBeInTheDocument(),
    );
    await expect(await dialog.findByText("Notification to captain")).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: "Finish boarding LH82" })).toBeDisabled();

    await userEvent.click(dialog.getByRole("checkbox", { name: CROSSCHECK }));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() => expect(args.submit).toHaveBeenCalledWith(loadsheetAsIssued()));
  },
};

export const LeavingTheForm: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "On the first step Cancel and Escape both leave without saving. On the next steps the same button reads Back and returns one step.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Plan preliminary payload");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.submit).not.toHaveBeenCalled();
  },
};
