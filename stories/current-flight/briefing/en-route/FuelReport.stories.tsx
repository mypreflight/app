import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { FixFuelReport } from "~/features/route/components/FuelReport/FixFuelReport";
import { FixFuelReportModal } from "~/features/route/components/FuelReport/FixFuelReportModal";
import type { FixFuelReading, PlannedRouteFix, ReportFixFuel } from "~/features/route/model/route.model";
import { dateToIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { natBriefing } from "../../../fixtures/briefing";
import { onCard } from "../../../support/frames";
import { openedDialog, pressConfirmShortcut } from "../../../support/modal";

const MINUTE = 60_000;

function minutesFromNow(minutes: number): Date {
  return new Date((Math.floor(Date.now() / MINUTE) + minutes) * MINUTE);
}

function currentMinutes(openedAt: Date): number[] {
  return [minutesFromNow(0).getTime(), Math.floor(openedAt.getTime() / MINUTE) * MINUTE];
}

const OCEANIC_ENTRY = natBriefing.route.fixes.find((fix) => fix.ident === "54N020W") as PlannedRouteFix;
const TITLE = "Fuel report at 54N020W";
const API_ROUND_TRIP_MS = 300;
const FUEL = "Fuel on board";
const TIME = "Time";
const TAKEOFF = minutesFromNow(-170);
const REPORTED_AT = minutesFromNow(-12);

const reported: PlannedRouteFix = {
  ...OCEANIC_ENTRY,
  fuelReport: { actualOnBoard: 31_900, reportedAt: REPORTED_AT.toISOString() },
};

type FuelArgs = {
  fix: PlannedRouteFix;
  takeoffTime: Date | null;
  onReport: ReportFixFuel;
  close: () => void;
};

function SavedAtFix({ fix: planned, takeoffTime, onReport }: FuelArgs) {
  const [fix, setFix] = useState(planned);

  const report = async (ordinal: number, reading: FixFuelReading) => {
    await onReport(ordinal, reading);
    setFix({
      ...fix,
      fuelReport: { actualOnBoard: reading.actualOnBoard, reportedAt: reading.reportedAt.toISOString() },
    });
  };

  return <FixFuelReport fix={fix} canReport={true} takeoffTime={takeoffTime} onReport={report} />;
}

async function reportAtTheFix(canvasElement: HTMLElement, tonnes: string) {
  const canvas = within(canvasElement);

  await userEvent.click(canvas.getByRole("button", { name: "Report actual fuel at 54N020W" }));

  const dialog = await openedDialog(canvasElement, TITLE);
  await userEvent.type(dialog.getByRole("spinbutton", { name: FUEL }), tonnes);
  await userEvent.click(dialog.getByRole("button", { name: "Save" }));

  await waitFor(() => expect(canvas.getByRole("button", { name: "Update actual fuel at 54N020W" })).toBeVisible());

  return canvas;
}

const meta = {
  title: "Current flight/Briefing/En route/Fuel report",
  component: FixFuelReportModal,
  args: {
    fix: OCEANIC_ENTRY,
    takeoffTime: TAKEOFF,
    onReport: fn(async () => {}),
    close: fn(),
  },
  argTypes: {
    fix: { control: false },
    takeoffTime: { control: false },
    onReport: { control: false },
    close: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
Opens from Report, or Update once a figure is saved, in the Fuel section of the fix card on the Tracking map and in the
nav log's expanded row, for the captain while the flight is in cruise. Climb and descent fixes count too.

- **Fuel on board** in tonnes, as read off the gauges, with the plan's EFOB below it. The field has focus when the dialog
  opens and stays quiet until the pilot leaves it. The figure is saved in kilograms.
- **Time** the fuel was read, in UTC as HH:mm or HHmm. It starts at the current minute for a new report and at the saved
  time for an update. It counts as the latest such time, so a fix passed before midnight and reported after it keeps the
  day before, and it must fall between takeoff and now.

Saving again replaces the figure and the time. The saved figure then reads in a pale amber below EFOB, a pale green
above it, and red with a warning below the plan's minimum fuel on board. LH82 at 54N020W, its oceanic entry on NAT E.
`,
      },
    },
  },
} satisfies Meta<FuelArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Reporting: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "LH82 crossed 54N020W and the pilot reports 32.1 t. The field has focus without an error, the plan's EFOB of 32.47 t sits below it, and the time starts at the current minute. The figure goes out as 32 100 kg, read now.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const openedAt = new Date();
    const dialog = await openedDialog(canvasElement, TITLE);
    const fuel = dialog.getByRole("spinbutton", { name: FUEL });

    await waitFor(() => expect(fuel).toHaveFocus());
    await expect(dialog.queryByText("Fuel on board is required")).toBeNull();
    await expect(dialog.getByText("Flight plan EFOB")).toHaveTextContent("Flight plan EFOB 32.47t");
    await expect([dateToIcaoTime(openedAt), dateToIcaoTime(new Date())]).toContain(
      (dialog.getByRole("textbox", { name: TIME }) as HTMLInputElement).value,
    );

    await userEvent.type(fuel, "32.1");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(args.close).toHaveBeenCalled());
    await expect(args.onReport).toHaveBeenCalledWith(36, { actualOnBoard: 32_100, reportedAt: expect.any(Date) });

    const [, { reportedAt }] = (args.onReport as ReturnType<typeof fn>).mock.calls[0] as [number, FixFuelReading];
    await expect(currentMinutes(openedAt)).toContain(reportedAt.getTime());
  },
};

export const KilogramsWithTheKeyboard: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A figure to the kilogram, 32.385 t, goes out as exactly 32 385 kg. A routine save also takes ⌘↵ (Ctrl↵ off Apple devices).",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await userEvent.type(dialog.getByRole("spinbutton", { name: FUEL }), "32.385");
    await pressConfirmShortcut(canvasElement);

    await waitFor(() =>
      expect(args.onReport).toHaveBeenCalledWith(36, { actualOnBoard: 32_385, reportedAt: expect.any(Date) }),
    );
  },
};

export const ReadEarlier: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "The pilot read the fuel over the fix 25 minutes ago and types that time as HHmm. It is saved as read, not as the time of the report.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const readAt = minutesFromNow(-25);
    const dialog = await openedDialog(canvasElement, TITLE);
    const time = dialog.getByRole("textbox", { name: TIME });

    await userEvent.type(dialog.getByRole("spinbutton", { name: FUEL }), "32.4");
    await userEvent.clear(time);
    await userEvent.type(time, dateToIcaoTime(readAt).replace(":", ""));
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(args.onReport).toHaveBeenCalledWith(36, { actualOnBoard: 32_400, reportedAt: readAt }));
  },
};

export const Updating: Story = {
  args: { fix: reported },
  parameters: {
    docs: {
      description: {
        story:
          "A figure was saved 12 minutes ago. The dialog opens on it and its time, and saving a corrected 31.85 t keeps that time.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    const fuel = dialog.getByRole("spinbutton", { name: FUEL });

    await expect(fuel).toHaveValue(31.9);
    await expect(dialog.getByRole("textbox", { name: TIME })).toHaveValue(dateToIcaoTime(REPORTED_AT));

    await userEvent.clear(fuel);
    await userEvent.type(fuel, "31.85");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(args.onReport).toHaveBeenCalledWith(36, { actualOnBoard: 31_850, reportedAt: REPORTED_AT }),
    );
  },
};

export const FuelThatIsNotAMass: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A missing figure, a negative one, one above 999.999 t or one finer than a kilogram stays in the dialog with a message below it.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    const fuel = dialog.getByRole("spinbutton", { name: FUEL });
    const enter = async (value: string, message: string) => {
      await userEvent.clear(fuel);
      await userEvent.type(fuel, value);
      await waitFor(() => expect(dialog.getByText(message)).toBeVisible());
    };

    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(dialog.getByText("Fuel on board is required")).toBeVisible());

    await enter("-1", "Cannot be negative");
    await enter("1000", "Cannot be more than 999.999 t");
    await enter("32.1234", "Maximum 3 decimal places allowed");

    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(args.onReport).not.toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const TimeOutsideTheFlight: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A time that is not a clock time, or falls before takeoff, stays in the dialog with a message below it. A time later than now counts as yesterday's, so it falls before takeoff too.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    const time = dialog.getByRole("textbox", { name: TIME });
    const outsideTheFlight = `Must be between takeoff (${dateToIcaoTime(TAKEOFF)}z) and now`;
    const enter = async (value: string) => {
      await userEvent.clear(time);
      if (value !== "") {
        await userEvent.type(time, value);
      }
      await userEvent.tab();
    };

    await userEvent.type(dialog.getByRole("spinbutton", { name: FUEL }), "32.1");

    await enter("");
    await waitFor(() => expect(dialog.getByText("Enter the time as HH:mm")).toBeVisible());

    await enter("25:00");
    await waitFor(() => expect(dialog.getByText("Enter the time as HH:mm")).toBeVisible());

    await enter(dateToIcaoTime(minutesFromNow(-200)));
    await waitFor(() => expect(dialog.getByText(outsideTheFlight)).toBeVisible());

    await enter(dateToIcaoTime(minutesFromNow(10)));
    await waitFor(() => expect(dialog.getByText(outsideTheFlight)).toBeVisible());

    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await expect(args.onReport).not.toHaveBeenCalled();
  },
};

export const Refused: Story = {
  args: {
    onReport: fn(
      () =>
        new Promise<void>((_, reject) =>
          setTimeout(
            () =>
              reject({
                statusCode: 400,
                error: "Bad Request",
                message: "Request validation failed.",
                violations: { reportedAt: ["reportedAt must not be in the future"] },
              }),
            API_ROUND_TRIP_MS,
          ),
        ),
    ),
  },
  parameters: {
    docs: {
      description: {
        story:
          "The computer's clock runs ahead of the API's, so the API refused the time as in the future. The dialog stays open and says why under the field.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await userEvent.type(dialog.getByRole("spinbutton", { name: FUEL }), "32.1");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(dialog.getByText("reportedAt must not be in the future")).toBeVisible());
    await expect(args.onReport).toHaveBeenCalled();
    await expect(args.close).not.toHaveBeenCalled();
  },
};

export const Saving: Story = {
  args: { onReport: fn(() => new Promise<void>(() => {})) },
  parameters: {
    docs: {
      description: {
        story: "The API hasn't answered yet, so neither button can be pressed again.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await userEvent.type(dialog.getByRole("spinbutton", { name: FUEL }), "32.1");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() => expect(dialog.getByRole("button", { name: /Saving…/ })).toBeDisabled());
    await expect(dialog.getByRole("button", { name: /^Cancel/ })).toBeDisabled();
    await expect(args.onReport).toHaveBeenCalledTimes(1);
  },
};

export const NotNow: Story = {
  parameters: {
    docs: {
      description: { story: "The pilot opened it by mistake: Cancel and Escape both close without saving." },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, TITLE);
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.close).toHaveBeenCalledTimes(2);
    await expect(args.onReport).not.toHaveBeenCalled();
  },
};

export const SavedBelowPlan: Story = {
  render: (args) => <SavedAtFix {...args} />,
  decorators: [onCard],
  parameters: {
    docs: {
      description: {
        story:
          "Opened from Report beside the fix's figures. The pilot saves 32.1 t, below the plan's 32.47 t, so the saved figure and its difference read in a pale amber.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = await reportAtTheFix(canvasElement, "32.1");

    await expect(args.onReport).toHaveBeenCalledWith(36, { actualOnBoard: 32_100, reportedAt: expect.any(Date) });
    await expect(canvas.getByText("32.10")).toHaveClass("text-amber-800");
    await expect(canvas.getByText("−0.37")).toHaveClass("text-amber-800");
    await expect(canvas.queryByRole("img", { name: "Below minimum fuel" })).toBeNull();
  },
};

export const SavedAbovePlan: Story = {
  render: (args) => <SavedAtFix {...args} />,
  decorators: [onCard],
  parameters: {
    docs: {
      description: {
        story: "The pilot saves 32.9 t, above the plan, so the saved figure and its difference read in a pale green.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = await reportAtTheFix(canvasElement, "32.9");

    await expect(canvas.getByText("32.90")).toHaveClass("text-green-800");
    await expect(canvas.getByText("+0.43")).toHaveClass("text-green-800");
  },
};

export const SavedBelowMinimum: Story = {
  render: (args) => <SavedAtFix {...args} />,
  decorators: [onCard],
  parameters: {
    docs: {
      description: {
        story:
          "The pilot saves 30 t, below the plan's minimum fuel on board of 30.33 t, so the saved figure reads in red with a warning.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = await reportAtTheFix(canvasElement, "30");

    await expect(canvas.getByText("30.00")).toHaveClass("text-red-700");
    await expect(canvas.getByRole("img", { name: "Below minimum fuel" })).toBeInTheDocument();
  },
};
