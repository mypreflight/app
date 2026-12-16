import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { FlightStatus } from "~/features/flight";
import { CloseFlightModal } from "~/features/flight/components/Modal/CloseFlightModal";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import type { FlightLoadsheet, Loadsheets } from "~/features/flight/model/flight.model";
import { natFlight, natLoadsheets, natTrackedFlight } from "../../fixtures/briefing";
import { openedDialog, pressConfirmShortcut } from "../../support/modal";

type CloseArgs = {
  loadsheets: Loadsheets;
  close: (actualFuelBurned: number) => Promise<void>;
  onClose: () => void;
};

const preliminary = natLoadsheets.preliminary as FlightLoadsheet;
const finalisedAt = new Date(Date.now() - 9 * 60 * 60 * 1000);
const withFinal: Loadsheets = {
  preliminary,
  final: { ...preliminary, isFinal: true, finalisedAt },
};
const withoutFinal: Loadsheets = { preliminary: null, final: null };

const actualFuelBurned = /^Actual fuel burned/;

const meta = {
  title: "Current flight/Tracking/Close flight",
  render: ({ loadsheets, close, onClose }) => (
    <TrackedFlightContext.Provider
      value={{ ...natTrackedFlight(natFlight(FlightStatus.OffboardingFinished)), loadsheets, close }}
    >
      <CloseFlightModal onClose={onClose} />
    </TrackedFlightContext.Provider>
  ),
  args: {
    loadsheets: withFinal,
    close: fn(async () => {}),
    onClose: fn(),
  },
  argTypes: {
    loadsheets: { control: false },
    close: { control: false },
    onClose: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Close flight, the last step on the Tracking page, for the captain once offboarding or unloading has
finished. Close flight stays off while an emergency is active or a delay report waits for a decision.

The pilot records the fuel actually burned, in tonnes. With a final loadsheet the dialog sets it beside the planned trip
fuel and shows the difference, amber above the plan and green below it. Closing can't be undone: the flight moves to
Flight history.
`,
      },
    },
  },
} satisfies Meta<CloseArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AbovePlan: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "LH82 planned 42.77 t of trip fuel and burned 43.1 t, so the difference reads +0.33 t in amber. Closing sends the figure in tonnes.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Close flight");
    await expect(dialog.getByText("Planned vs actual")).toBeInTheDocument();
    await expect(dialog.getByText("42.77 t")).toBeInTheDocument();

    await userEvent.type(dialog.getByRole("spinbutton", { name: actualFuelBurned }), "43.1");

    await expect(dialog.getByText("43.1 t")).toBeInTheDocument();
    await expect(dialog.getByText("+0.33 t")).toHaveClass("text-amber-700");

    await userEvent.click(dialog.getByRole("button", { name: "Close flight" }));

    await waitFor(() => expect(args.close).toHaveBeenCalledWith(43.1));
    await waitFor(() => expect(args.onClose).toHaveBeenCalled());
  },
};

export const BelowPlanWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "LH82 burned 42.5 t, less than planned, so the difference reads green. The pilot closes with ⌘↵ (Ctrl↵ off Apple devices).",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Close flight");
    await userEvent.type(dialog.getByRole("spinbutton", { name: actualFuelBurned }), "42.5");

    await expect(dialog.getByText("-0.27 t")).toHaveClass("text-emerald-700");

    await pressConfirmShortcut(canvasElement);

    await waitFor(() => expect(args.close).toHaveBeenCalledWith(42.5));
  },
};

export const WithoutFinalLoadsheet: Story = {
  args: { loadsheets: withoutFinal },
  parameters: {
    docs: {
      description: {
        story: "The flight has no final loadsheet to compare against, so the dialog asks for the figure alone.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Close flight");
    await expect(dialog.queryByText("Planned vs actual")).toBeNull();

    await userEvent.type(dialog.getByRole("spinbutton", { name: actualFuelBurned }), "41.875");
    await userEvent.click(dialog.getByRole("button", { name: "Close flight" }));

    await waitFor(() => expect(args.close).toHaveBeenCalledWith(41.875));
  },
};

export const FuelBurnedRequired: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The figure is missing, zero, or more precise than a kilogram. The field says why and the flight stays open.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Close flight");
    const field = dialog.getByRole("spinbutton", { name: actualFuelBurned });

    await userEvent.click(dialog.getByRole("button", { name: "Close flight" }));
    await waitFor(() => expect(dialog.getByText("Actual fuel burned is required")).toBeVisible());

    await userEvent.type(field, "0");
    await waitFor(() => expect(dialog.getByText("Must be greater than zero")).toBeVisible());

    await userEvent.clear(field);
    await userEvent.type(field, "43.1234");
    await waitFor(() => expect(dialog.getByText("Maximum 3 decimal places allowed")).toBeVisible());

    await userEvent.click(dialog.getByRole("button", { name: "Close flight" }));
    await expect(args.close).not.toHaveBeenCalled();
    await expect(args.onClose).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  args: {
    close: fn(async () =>
      Promise.reject({
        statusCode: 400,
        error: "Bad Request",
        message: "Cannot close flight with an unresolved emergency.",
      }),
    ),
  },
  parameters: {
    docs: {
      description: {
        story:
          "An emergency was declared after the dialog opened, so the API refused to close the flight. The dialog stays open with the figure as typed, and a toast in the app says why.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Close flight");
    const field = dialog.getByRole("spinbutton", { name: actualFuelBurned });
    await userEvent.type(field, "43.1");
    await userEvent.click(dialog.getByRole("button", { name: "Close flight" }));

    await waitFor(() => expect(args.close).toHaveBeenCalledWith(43.1));
    await expect(args.onClose).not.toHaveBeenCalled();
    await expect(field).toHaveValue(43.1);
    await expect(dialog.getByRole("button", { name: "Close flight" })).toBeEnabled();
  },
};

export const KeepingItOpen: Story = {
  parameters: {
    docs: {
      description: {
        story: "The pilot isn't done yet: Cancel and Escape both close the dialog and leave the flight open.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Close flight");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.onClose).toHaveBeenCalledTimes(2);
    await expect(args.close).not.toHaveBeenCalled();
  },
};
