import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { type Flight, FlightStatus } from "~/features/flight";
import { CancelFlightModal } from "~/features/flight/components/Modal/CancelFlightModal";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import type { CancelFlightRequest } from "~/features/flight/request";
import { flightFixture, trackedFlight } from "../../fixtures/flights";
import { openedDialog } from "../../support/modal";

type CancelArgs = {
  flight: Flight;
  cancel: (body: CancelFlightRequest) => Promise<void>;
  close: () => void;
  onCancelled: () => void;
  onReportDiversion?: () => void;
};

function ownImport(status: FlightStatus): Flight {
  const flight = flightFixture({ status });
  flight.isPlannedByOperations = false;
  return flight;
}

const meta = {
  title: "Current flight/Records/Cancel flight",
  render: ({ flight, cancel, close, onCancelled, onReportDiversion }) => (
    <TrackedFlightContext.Provider value={{ ...trackedFlight(flight), cancel }}>
      <CancelFlightModal close={close} onCancelled={onCancelled} onReportDiversion={onReportDiversion} />
    </TrackedFlightContext.Provider>
  ),
  args: {
    flight: flightFixture({ status: FlightStatus.CheckedIn }),
    cancel: fn(async () => {}),
    close: fn(),
    onCancelled: fn(),
  },
  argTypes: {
    flight: { control: false },
    cancel: { control: false },
    close: { control: false },
    onCancelled: { control: false },
    onReportDiversion: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Cancel flight on the flight page's bottom bar, for the captain and Operations, from check-in until landing.

- **Reason.** One of the reasons a pilot or Operations can give. The system's own reasons are never offered. A note is
  optional, up to 280 characters, and required for Other. Only the captain and Operations see either.
- **Flights Operations planned.** The dialog asks whether to fly the flight again, which puts a copy back to Ready, or
  to drop it, so a rotation moves on to its next leg. A pilot's own import has no such choice: they import it again.
- **In the air.** It offers Report diversion instead, for a flight that will land somewhere else.
`,
      },
    },
  },
} satisfies Meta<CancelArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PlannedByOperations: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Operations planned the flight and it is still on the ground: the pilot gives a reason and chooses to fly it again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement);
    await userEvent.selectOptions(await dialog.findByRole("combobox", { name: /Reason/ }), "weather");
    await expect(dialog.getByText(/the aircraft and the pilot are back at [A-Z]{3}\./)).toBeInTheDocument();
    await userEvent.click(dialog.getByRole("radio", { name: /^Fly it again/ }));
    await userEvent.click(dialog.getByRole("button", { name: "Cancel flight" }));
    await waitFor(() => expect(args.cancel).toHaveBeenCalledWith({ reason: "weather", note: null, flyAgain: true }), {
      timeout: 3000,
    });
    await expect(args.close).toHaveBeenCalled();
    await expect(args.onCancelled).toHaveBeenCalled();
  },
};

export const ChoosingWhatHappensIsRequired: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A flight Operations planned can't be cancelled until the pilot says whether it is flown again or dropped.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement);
    await userEvent.selectOptions(await dialog.findByRole("combobox", { name: /Reason/ }), "aircraft_problem");
    await userEvent.click(dialog.getByRole("button", { name: "Cancel flight" }));
    await waitFor(() => expect(dialog.getByText("Choose whether to fly it again")).toBeVisible(), { timeout: 3000 });
    await expect(args.cancel).not.toHaveBeenCalled();
    await expect(args.onCancelled).not.toHaveBeenCalled();
  },
};

export const OwnImport: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot imported the flight themselves, so there is no choice to make, and a note goes with the reason.",
      },
    },
  },
  args: { flight: ownImport(FlightStatus.BoardingStarted) },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement);
    await userEvent.selectOptions(await dialog.findByRole("combobox", { name: /Reason/ }), "wrong_plan_imported");
    await expect(dialog.queryByRole("radio", { name: /^Fly it again/ })).toBeNull();
    await userEvent.type(dialog.getByRole("textbox", { name: /Note/ }), "  Imported yesterday's OFP.  ");
    await userEvent.click(dialog.getByRole("button", { name: "Cancel flight" }));
    await waitFor(
      () =>
        expect(args.cancel).toHaveBeenCalledWith({
          reason: "wrong_plan_imported",
          note: "Imported yesterday's OFP.",
          flyAgain: false,
        }),
      { timeout: 3000 },
    );
  },
};

export const OtherNeedsANote: Story = {
  parameters: {
    docs: { description: { story: "The pilot chose Other as the reason, which needs a note to say why." } },
  },
  args: { flight: ownImport(FlightStatus.CheckedIn) },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement);
    await userEvent.selectOptions(await dialog.findByRole("combobox", { name: /Reason/ }), "other");
    await userEvent.click(dialog.getByRole("button", { name: "Cancel flight" }));
    await waitFor(() => expect(dialog.getByText("Say why the flight is cancelled")).toBeVisible(), { timeout: 3000 });
    await expect(args.cancel).not.toHaveBeenCalled();
  },
};

export const InTheAir: Story = {
  parameters: {
    docs: { description: { story: "The flight is airborne, so the dialog offers to report a diversion instead." } },
  },
  args: {
    flight: ownImport(FlightStatus.InCruise),
    onReportDiversion: fn(),
  },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(await (await openedDialog(canvasElement)).findByRole("button", { name: "Report diversion" }));
    await expect(args.onReportDiversion).toHaveBeenCalled();
  },
};
