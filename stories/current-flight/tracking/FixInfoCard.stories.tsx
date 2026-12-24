import type { Meta, StoryObj } from "@storybook/react-vite";
import React, { type ComponentProps, useState } from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { FixInfoCard } from "~/features/route/components/Chart/FixInfoCard";
import { buildFixInsights } from "~/features/route/model/calculation/routeInsights.calculation";
import type { PlannedRouteFix } from "~/features/route/model/route.model";
import type { FixInsight } from "~/features/route/model/routeInsights.model";
import { dateToIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { atWidth } from "../../support/frames";

const OCEANIC_FIX: PlannedRouteFix = {
  ordinal: 11,
  ident: "5620N",
  latitude: 56,
  longitude: -20,
  altitude: 37_000,
  elapsedSeconds: 9_900,
  distanceNm: 181,
  trackTrue: 283,
  trackMag: 291,
  viaAirway: "NATA",
  stage: "CRZ",
  fuel: { flow: 11_164, leg: 2_791, used: 33_771, minimumOnBoard: 31_329, plannedOnBoard: 37_065 },
  fuelReport: null,
  oat: -50,
  isaDeviation: 7,
  tropopause: 36_500,
  mora: 2_000,
  fir: "EGGX",
  wind: {
    direction: 267,
    speed: 71,
    levels: [
      { altitude: 0, direction: 267, speed: 21, oat: 22 },
      { altitude: 10_000, direction: 272, speed: 36, oat: 2 },
      { altitude: 18_000, direction: 276, speed: 47, oat: -14 },
      { altitude: 24_000, direction: 279, speed: 55, oat: -26 },
      { altitude: 30_000, direction: 282, speed: 64, oat: -37 },
      { altitude: 34_000, direction: 284, speed: 70, oat: -45 },
      { altitude: 38_000, direction: 286, speed: 75, oat: -50 },
    ],
  },
};

const AT_A_FORECAST_LEVEL: PlannedRouteFix = { ...OCEANIC_FIX, altitude: 38_000 };

const TOP_OF_CLIMB: PlannedRouteFix = {
  ...OCEANIC_FIX,
  ident: "TOC",
  viaAirway: null,
  stage: "CLB",
  distanceNm: null,
  trackTrue: null,
  trackMag: null,
  fuel: { flow: null, leg: null, used: null, minimumOnBoard: null, plannedOnBoard: null },
  isaDeviation: null,
  tropopause: null,
  mora: null,
  fir: null,
  wind: { direction: null, speed: null, levels: [] },
};

const MINUTE = 60_000;

function minutesFromNow(minutes: number): Date {
  return new Date((Math.floor(Date.now() / MINUTE) + minutes) * MINUTE);
}

const REPORTED_AT = minutesFromNow(-20);

const REPORTED_FIX: PlannedRouteFix = {
  ...OCEANIC_FIX,
  fuelReport: { actualOnBoard: 36_900, reportedAt: REPORTED_AT.toISOString() },
};

const TAKEOFF = minutesFromNow(-60);

function insightOf(fix: PlannedRouteFix): FixInsight {
  return buildFixInsights([fix])[0];
}

async function openedDialog() {
  const body = within(document.body);

  await waitFor(() => expect(body.getByRole("dialog")).toBeVisible());

  const dialog = within(body.getByRole("dialog"));
  await waitFor(() => expect(dialog.getByRole("spinbutton", { name: "Fuel on board" })).toHaveFocus());

  return dialog;
}

const meta = {
  title: "Current flight/Tracking/Fix info card",
  component: FixInfoCard,
  decorators: [atWidth(352)],
  args: {
    insight: insightOf(OCEANIC_FIX),
    onClose: fn(),
    onCenter: fn(),
    onPrevious: fn(),
    onNext: fn(),
  },
  argTypes: {
    insight: { control: false, description: "The planned fix, with its distance flown and fuel margin." },
    onClose: { description: "Called by the close button." },
    onCenter: { description: "Called by the center button, to zoom in and center the map on the fix." },
    onPrevious: { description: "Called by the back arrow. Left out at the first fix, which disables the arrow." },
    onNext: { description: "Called by the forward arrow. Left out at the last fix, which disables the arrow." },
    canReportFuel: { description: "Whether the flight is in cruise, the only time actual fuel can be saved." },
    takeoffTime: { control: false, description: "The flight's actual takeoff, the earliest time a report can carry." },
    onReportFuel: {
      description: "Called with the fix's ordinal, the fuel on board in kilograms and the time it was read.",
    },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens at the top right of the Tracking map when a fix's dot or name is clicked, and shows that fix's figures in four sections. It stays open until closed or until another fix is clicked. The header and close button stay in place while the figures scroll.",
      },
    },
  },
} satisfies Meta<typeof FixInfoCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const FullPlan: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A fix from a full flight plan, with the FIR's name. Meta, Flight fix and Fuel share four columns, with each label above its value. Wind and environment starts open, because the planned FL370 falls between the forecast's FL340 and FL380, and the table shows the wind on either side of it. Fuel's heading names the flight plan as the source of its figures.",
      },
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent)).toEqual([
      "Meta",
      "Flight fix",
      "Fuel · Flight plan",
      "Wind and environment",
    ]);
    await expect(canvas.getByRole("button", { name: "Meta" })).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByRole("button", { name: "Wind and environment" })).toHaveAttribute("aria-expanded", "true");
    await expect(canvas.getByRole("rowheader", { name: "FL370 plan" })).toBeVisible();
    await expect(await canvas.findByText("SHANWICK OCEANIC")).toBeInTheDocument();
    await expect(canvas.getByText("EFOB").getBoundingClientRect().top).toBe(
      canvas.getByText("Leg burn").getBoundingClientRect().top,
    );
    await expect(canvas.getByText("Position").getBoundingClientRect().top).toBe(
      canvas.getByText("Track mag").getBoundingClientRect().top,
    );
    await expect(canvas.getByText("Tropopause").getBoundingClientRect().left).toBe(
      canvas.getByText("EFOB").getBoundingClientRect().left,
    );
    await expect(canvas.getByText("Wind", { selector: "dt" }).getBoundingClientRect().left).toBe(
      canvas.getByText("Leg burn").getBoundingClientRect().left,
    );
    await expect(canvas.queryByText("AFOB")).toBeNull();
    await expect(canvas.queryByRole("button", { name: /actual fuel/ })).toBeNull();

    await userEvent.click(canvas.getByRole("button", { name: "Previous fix" }));
    await userEvent.click(canvas.getByRole("button", { name: "Next fix" }));
    await userEvent.click(canvas.getByRole("button", { name: "Center on 5620N" }));
    await userEvent.click(canvas.getByRole("button", { name: "Close 5620N" }));

    await expect(args.onPrevious).toHaveBeenCalledOnce();
    await expect(args.onNext).toHaveBeenCalledOnce();
    await expect(args.onCenter).toHaveBeenCalledOnce();
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};

export const AtAForecastLevel: Story = {
  args: { insight: insightOf(AT_A_FORECAST_LEVEL) },
  parameters: {
    docs: {
      description: {
        story: "A fix planned at one of the forecast's own levels. Wind and environment starts folded.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("button", { name: "Wind and environment" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
    await expect(canvas.queryAllByRole("rowheader")).toEqual([]);
  },
};

function SteppingCard(args: ComponentProps<typeof FixInfoCard>) {
  const [fix, setFix] = useState(AT_A_FORECAST_LEVEL);

  return (
    <FixInfoCard
      {...args}
      insight={insightOf(fix)}
      onPrevious={() => setFix(AT_A_FORECAST_LEVEL)}
      onNext={() => setFix(OCEANIC_FIX)}
    />
  );
}

export const FollowsTheFix: Story = {
  render: (args) => <SteppingCard {...args} />,
  parameters: {
    docs: {
      description: {
        story:
          "Stepping between fixes, Wind and environment opens where the planned level falls between the forecast's levels and folds where it is one of them, until the section is folded or opened by hand. That choice then holds for every fix.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const wind = () => canvas.getByRole("button", { name: "Wind and environment" });

    await expect(wind()).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(canvas.getByRole("button", { name: "Next fix" }));
    await expect(wind()).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(canvas.getByRole("button", { name: "Previous fix" }));
    await expect(wind()).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(canvas.getByRole("button", { name: "Next fix" }));
    await userEvent.click(wind());
    await expect(wind()).toHaveAttribute("aria-expanded", "false");

    await userEvent.click(canvas.getByRole("button", { name: "Previous fix" }));
    await userEvent.click(canvas.getByRole("button", { name: "Next fix" }));
    await expect(wind()).toHaveAttribute("aria-expanded", "false");
    await expect(canvas.queryAllByRole("rowheader")).toEqual([]);
  },
};

export const LastFix: Story = {
  args: { onNext: undefined },
  parameters: {
    docs: {
      description: { story: "The last fix on the route has no next fix, so its forward arrow is disabled." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("button", { name: "Next fix" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Previous fix" })).toBeEnabled();
  },
};

export const FoldingSections: Story = {
  parameters: {
    docs: {
      description: {
        story: "Each section folds from its heading. The wind levels read from the highest down.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByRole("rowheader").map((level) => level.textContent)).toEqual([
      "FL380",
      "FL370plan",
      "FL340",
      "FL300",
      "FL240",
      "FL180",
      "10,000ft",
      "0ft",
    ]);

    await userEvent.click(canvas.getByRole("button", { name: "Wind and environment" }));

    await expect(canvas.queryAllByRole("rowheader")).toEqual([]);

    await userEvent.click(canvas.getByRole("button", { name: "Fuel · Flight plan" }));

    await expect(canvas.queryByText("EFOB")).toBeNull();
    await expect(canvas.getByRole("button", { name: "Fuel · Flight plan" })).toHaveAttribute("aria-expanded", "false");
  },
};

export const PseudoFixWithoutData: Story = {
  args: { insight: insightOf(TOP_OF_CLIMB) },
  parameters: {
    docs: {
      description: {
        story: "A fix the plan says little about: no airway, dashes for missing figures and no wind section.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() => expect(canvas.getByRole("heading", { name: "(TOC)" })).toBeVisible());
    await expect(canvas.queryByRole("heading", { name: "Wind and environment" })).toBeNull();
  },
};

export const ShortOfHeight: Story = {
  decorators: [
    (Story) => (
      <div className="flex h-64 items-start">
        <Story />
      </div>
    ),
  ],
  args: { className: "max-h-full", insight: insightOf(AT_A_FORECAST_LEVEL) },
  parameters: {
    docs: {
      description: {
        story:
          "On a short map the figures scroll inside the card and the close button stays visible. Opening a section at the bottom scrolls it into view.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await waitFor(() => expect(canvas.getByRole("button", { name: "Close 5620N" })).toBeVisible());

    const card = canvasElement.querySelector("section");

    await expect(card?.getBoundingClientRect().height).toBeLessThanOrEqual(256);

    await userEvent.click(canvas.getByRole("button", { name: "Wind and environment" }));

    const [highestLevel] = canvas.getAllByRole("rowheader");

    await expect(highestLevel.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      card?.getBoundingClientRect().bottom ?? 0,
    );
  },
};

export const ReportingFuelInCruise: Story = {
  args: { canReportFuel: true, onReportFuel: fn(async () => {}) },
  parameters: {
    docs: {
      description: {
        story:
          "While the flight is in cruise, a small button below the plan opens a modal that takes the fuel on board read at this fix, in tonnes, with the plan's EFOB below it, and beside it the time it was read, in UTC, which starts at the current minute. The fuel field has focus when the modal opens, and focus returns to the button when it closes.",
      },
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(document.body);
    const report = canvas.getByRole("button", { name: "Report actual fuel at 5620N" });

    await expect(canvas.getByText("AFOB")).toBeVisible();
    await expect(canvas.getByText("Report time")).toBeVisible();

    const opened = new Date();
    await userEvent.click(report);

    const dialog = await openedDialog();
    const input = dialog.getByRole("spinbutton", { name: "Fuel on board" });

    await waitFor(() => expect(input).toHaveFocus());
    await expect(dialog.queryByText("Fuel on board is required")).toBeNull();
    await expect(dialog.getByText("Fuel report at 5620N")).toBeInTheDocument();
    await waitFor(() => expect(dialog.getByText("Flight plan EFOB")).toBeVisible());
    await expect([dateToIcaoTime(opened), dateToIcaoTime(new Date())]).toContain(
      (dialog.getByRole("textbox", { name: "Time" }) as HTMLInputElement).value,
    );
    await expect(dialog.getByRole("textbox", { name: "Time" }).getBoundingClientRect().top).toBe(
      input.getBoundingClientRect().top,
    );

    await userEvent.type(input, "36.9");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(args.onReportFuel).toHaveBeenCalledWith(11, { actualOnBoard: 36_900, reportedAt: expect.any(Date) }),
    );
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
    await waitFor(() => expect(report).toHaveFocus());
  },
};

export const ReportingFuelReadEarlier: Story = {
  args: { canReportFuel: true, onReportFuel: fn(async () => {}) },
  parameters: {
    docs: {
      description: {
        story:
          "A pilot who reads the fuel over the fix and reports it later types the time it was read in UTC, as HH:mm or HHmm. It counts as the latest such time, so a fix passed before midnight and reported after it keeps the day before.",
      },
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const readAt = minutesFromNow(-30);

    await userEvent.click(canvas.getByRole("button", { name: "Report actual fuel at 5620N" }));

    const dialog = await openedDialog();
    const time = dialog.getByRole("textbox", { name: "Time" });

    await userEvent.type(dialog.getByRole("spinbutton", { name: "Fuel on board" }), "36.9");
    await userEvent.clear(time);
    await userEvent.type(time, dateToIcaoTime(readAt).replace(":", ""));
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(args.onReportFuel).toHaveBeenCalledWith(11, { actualOnBoard: 36_900, reportedAt: readAt }),
    );
  },
};

export const RefusesATimeOutsideTheFlight: Story = {
  args: { canReportFuel: true, takeoffTime: TAKEOFF, onReportFuel: fn(async () => {}) },
  parameters: {
    docs: {
      description: {
        story:
          "A time that is not a clock time, or falls before takeoff, stays in the modal with a message below it. A time later than now counts as yesterday's, so it falls before takeoff too.",
      },
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const outsideTheFlight = `Must be between takeoff (${dateToIcaoTime(TAKEOFF)}z) and now`;

    await userEvent.click(canvas.getByRole("button", { name: "Report actual fuel at 5620N" }));

    const dialog = await openedDialog();
    const time = dialog.getByRole("textbox", { name: "Time" });
    const enter = async (value: string) => {
      await userEvent.clear(time);
      if (value !== "") {
        await userEvent.type(time, value);
      }
      await userEvent.tab();
    };

    await userEvent.type(dialog.getByRole("spinbutton", { name: "Fuel on board" }), "36.9");

    await enter("");
    await waitFor(() => expect(dialog.getByText("Enter the time as HH:mm")).toBeVisible());

    await enter("25:00");
    await waitFor(() => expect(dialog.getByText("Enter the time as HH:mm")).toBeVisible());

    await enter(dateToIcaoTime(minutesFromNow(-90)));
    await waitFor(() => expect(dialog.getByText(outsideTheFlight)).toBeVisible());

    await enter(dateToIcaoTime(minutesFromNow(-30)));
    await waitFor(() => expect(dialog.queryByText(outsideTheFlight)).toBeNull());

    await enter(dateToIcaoTime(minutesFromNow(10)));
    await waitFor(() => expect(dialog.getByText(outsideTheFlight)).toBeVisible());

    await userEvent.click(dialog.getByRole("button", { name: "Save" }));

    await expect(args.onReportFuel).not.toHaveBeenCalled();
  },
};

export const RefusesFuelThatIsNotAMass: Story = {
  args: { canReportFuel: true, onReportFuel: fn(async () => {}) },
  parameters: {
    docs: {
      description: { story: "A figure that cannot be fuel on board stays in the modal with a message below it." },
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(document.body);

    await userEvent.click(canvas.getByRole("button", { name: "Report actual fuel at 5620N" }));

    const dialog = await openedDialog();

    await userEvent.click(dialog.getByRole("button", { name: "Save" }));
    await waitFor(() => expect(dialog.getByText("Fuel on board is required")).toBeVisible());

    await userEvent.type(dialog.getByRole("spinbutton", { name: "Fuel on board" }), "-1");
    await waitFor(() => expect(dialog.getByText("Cannot be negative")).toBeVisible());

    await expect(args.onReportFuel).not.toHaveBeenCalled();

    await userEvent.click(dialog.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
  },
};

export const ReportedFuelInCruise: Story = {
  args: { insight: insightOf(REPORTED_FIX), canReportFuel: true, onReportFuel: fn(async () => {}) },
  parameters: {
    docs: {
      description: {
        story:
          "A saved figure shows below the plan, directly under EFOB, with the time it was read, and stays editable while the flight is in cruise. The modal opens on the saved figure and time, and saving again replaces both.",
      },
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);
    const body = within(document.body);
    const section = within(
      canvas.getByRole("button", { name: "Fuel · Flight plan" }).closest("section") as HTMLElement,
    );
    const edit = canvas.getByRole("button", { name: "Update actual fuel at 5620N" });

    await expect(section.getByText("36.90")).toBeVisible();
    await expect(section.getByText("36.90")).toHaveClass("text-amber-800");
    await expect(section.getByText("−0.17")).toBeVisible();
    await expect(section.getByText(dateToIcaoTime(REPORTED_AT))).toBeVisible();
    await expect(section.getByText("AFOB").getBoundingClientRect().left).toBe(
      section.getByText("EFOB").getBoundingClientRect().left,
    );

    await userEvent.click(edit);

    const firstOpen = await openedDialog();

    await expect(firstOpen.getByText("Fuel report at 5620N")).toBeInTheDocument();
    await expect(firstOpen.getByRole("spinbutton", { name: "Fuel on board" })).toHaveValue(36.9);
    await expect(firstOpen.getByRole("textbox", { name: "Time" })).toHaveValue(dateToIcaoTime(REPORTED_AT));

    await userEvent.click(firstOpen.getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());

    await userEvent.click(edit);

    const secondOpen = await openedDialog();
    const input = secondOpen.getByRole("spinbutton", { name: "Fuel on board" });

    await userEvent.clear(input);
    await userEvent.type(input, "36.85");
    await userEvent.click(secondOpen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(args.onReportFuel).toHaveBeenCalledWith(11, {
        actualOnBoard: 36_850,
        reportedAt: REPORTED_AT,
      }),
    );
    await waitFor(() => expect(body.queryByRole("dialog")).toBeNull());
  },
};

export const FuelBelowMinimum: Story = {
  args: {
    insight: insightOf({
      ...OCEANIC_FIX,
      fuelReport: { actualOnBoard: 30_000, reportedAt: "2026-11-02T14:05:00.000Z" },
    }),
  },
  parameters: {
    docs: {
      description: { story: "Fuel below the plan's minimum reads in red with a warning icon." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("img", { name: "Below minimum fuel" })).toBeVisible();
    await expect(canvas.getByText("30.00")).toHaveClass("text-red-700");
    await expect(canvas.getByText("−7.07")).toHaveClass("text-red-700");
  },
};

export const ReportedFuelAfterCruise: Story = {
  args: { insight: insightOf(REPORTED_FIX) },
  parameters: {
    docs: {
      description: { story: "After landing the figure stays on the fix, and it can no longer be changed." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("AFOB")).toBeVisible();
    await expect(canvas.getByText("36.90")).toBeVisible();
    await expect(canvas.getByText(dateToIcaoTime(REPORTED_AT))).toBeVisible();
    await expect(canvas.queryByRole("button", { name: /actual fuel/ })).toBeNull();
  },
};
