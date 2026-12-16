import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor } from "storybook/test";
import { FileDelayReportModal } from "~/features/delay/components/FileDelayReportModal";
import { DelayReasonCategory } from "~/features/delay/i18n";
import { DelayReasonCode } from "~/features/delay/model/delay.model";
import type { ReportDelayRequest } from "~/features/delay/request";
import { type Flight, FlightStatus } from "~/features/flight";
import { TrackedFlightContext } from "~/features/flight/hooks/useTrackedFlight";
import { flightFixture, trackedFlight } from "../../../fixtures/flights";
import { openedDialog } from "../../../support/modal";

type FileArgs = {
  flight: Flight;
  maxMinutes: number;
  fileDelayReport: (body: ReportDelayRequest) => Promise<void>;
  close: () => void;
};

const noDelayRequest = { statusCode: 404, message: "This flight has no delay request." };

const delayMinutes = /^Delay minutes/;

const meta = {
  title: "Current flight/Documents/Delay report/File delay report",
  render: ({ flight, maxMinutes, fileDelayReport, close }) => (
    <TrackedFlightContext.Provider value={{ ...trackedFlight(flight), fileDelayReport }}>
      <FileDelayReportModal maxMinutes={maxMinutes} close={close} />
    </TrackedFlightContext.Provider>
  ),
  args: {
    flight: flightFixture({ status: FlightStatus.InCruise, delayMinutes: 25 }),
    maxMinutes: 18,
    fileDelayReport: fn(async () => {}),
    close: fn(),
  },
  argTypes: {
    flight: { control: false },
    fileDelayReport: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from File delay report in the flight's Delay report document, for the pilot. The document holds a delay once the
flight is off-block more than 3 minutes late, and the button stays on while some of it is unallocated and Operations
haven't settled it.

Each report gives one coded reason, grouped as ATC, ramp, engineering, ground equipment and operational delays, to
some or all of the unallocated minutes, with an optional note for Operations, who accept or reject it. The label says
how many minutes are left, and the form refuses more.
`,
      },
    },
  },
} satisfies Meta<FileArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AllocatingPartOfTheDelay: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "AA4912 left 25 minutes late and 7 are already allocated. The pilot files 12 of the 18 left as an ATC startup delay, with a note.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "File delay report");
    const reason = dialog.getByRole("combobox", { name: /^Reason/ });
    await expect(reason).toHaveValue(DelayReasonCode.Other);
    await expect(dialog.getAllByRole("group").map((group) => group.getAttribute("label"))).toEqual(
      Object.values(DelayReasonCategory),
    );

    await userEvent.selectOptions(reason, DelayReasonCode.AtcStartup);
    await userEvent.clear(dialog.getByRole("spinbutton", { name: "Delay minutes (up to 18 unallocated)" }));
    await userEvent.type(dialog.getByRole("spinbutton", { name: delayMinutes }), "12");
    await userEvent.type(dialog.getByRole("textbox", { name: /^Note/ }), "  Startup held for the departure slot.  ");
    await userEvent.click(dialog.getByRole("button", { name: /^File report/ }));

    await waitFor(() =>
      expect(args.fileDelayReport).toHaveBeenCalledWith({
        reasonCode: DelayReasonCode.AtcStartup,
        delayMinutes: 12,
        freeText: "Startup held for the departure slot.",
      }),
    );
    await waitFor(() => expect(args.close).toHaveBeenCalled());
  },
};

export const WithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot puts all 18 minutes on a broken tug and files with ⌘↵ (Ctrl↵ off Apple devices) from the empty note. Without a note, the report carries none.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "File delay report");
    await userEvent.selectOptions(dialog.getByRole("combobox", { name: /^Reason/ }), DelayReasonCode.TugBroken);
    await userEvent.clear(dialog.getByRole("spinbutton", { name: delayMinutes }));
    await userEvent.type(dialog.getByRole("spinbutton", { name: delayMinutes }), "18");
    await userEvent.click(dialog.getByRole("textbox", { name: /^Note/ }));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await waitFor(() => expect(args.fileDelayReport).toHaveBeenCalledTimes(1));
    const [report] = (args.fileDelayReport as ReturnType<typeof fn>).mock.calls[0] as [ReportDelayRequest];
    await expect(report).toStrictEqual({
      reasonCode: DelayReasonCode.TugBroken,
      delayMinutes: 18,
    });
  },
};

export const MinutesOutOfRange: Story = {
  args: { maxMinutes: 1 },
  parameters: {
    docs: {
      description: {
        story:
          "One minute of the delay is left. The form refuses no minutes at all, then two, and sends nothing until the figure fits.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "File delay report");
    const minutes = dialog.getByRole("spinbutton", { name: "Delay minutes (up to 1 unallocated)" });

    await userEvent.click(dialog.getByRole("button", { name: /^File report/ }));
    await waitFor(() => expect(dialog.getByText("At least 1 minute")).toBeVisible());

    await userEvent.clear(minutes);
    await userEvent.type(minutes, "2");
    await userEvent.click(dialog.getByRole("button", { name: /^File report/ }));
    await waitFor(() => expect(dialog.getByText("At most 1 unallocated minute remaining")).toBeVisible());

    await expect(args.fileDelayReport).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  args: {
    fileDelayReport: fn(async () => {
      throw noDelayRequest;
    }),
  },
  parameters: {
    docs: {
      description: {
        story:
          "The API refuses the report, here because the flight's delay is gone. The dialog stays open with what the pilot entered, and the message goes to a toast.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "File delay report");
    await userEvent.clear(dialog.getByRole("spinbutton", { name: delayMinutes }));
    await userEvent.type(dialog.getByRole("spinbutton", { name: delayMinutes }), "5");
    await userEvent.click(dialog.getByRole("button", { name: /^File report/ }));

    await waitFor(() =>
      expect(args.fileDelayReport).toHaveBeenCalledWith({ reasonCode: DelayReasonCode.Other, delayMinutes: 5 }),
    );
    await expect(dialog.getByRole("spinbutton", { name: delayMinutes })).toHaveValue(5);
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const KeepingItUnfiled: Story = {
  parameters: {
    docs: {
      description: { story: "The pilot changed their mind: Cancel and Escape both close it without filing." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "File delay report");
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.fileDelayReport).not.toHaveBeenCalled();
  },
};
