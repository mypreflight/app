import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { NavLog } from "~/features/route/components/NavLog/NavLog";
import { buildFixInsights } from "~/features/route/model/calculation/routeInsights.calculation";
import type { RouteEndpoints } from "~/features/route/model/filedRoute.model";
import type { PlannedRouteFix } from "~/features/route/model/route.model";
import { atWidth, CARD_WIDTHS } from "../../../support/frames";

const FIX: PlannedRouteFix = {
  ordinal: 3,
  ident: "CMK",
  latitude: 41.28,
  longitude: -73.58,
  altitude: 33_000,
  elapsedSeconds: 1_800,
  distanceNm: 51,
  trackTrue: 245,
  trackMag: 259,
  viaAirway: null,
  stage: "CRZ",
  fuel: { flow: 6_100, leg: 900, used: 3_550, minimumOnBoard: 2_150, plannedOnBoard: 8_050 },
  fuelReport: null,
  oat: null,
  isaDeviation: null,
  tropopause: null,
  mora: null,
  fir: null,
  wind: { direction: null, speed: null, levels: [] },
};

const REPORTED_FIX: PlannedRouteFix = {
  ...FIX,
  ordinal: 4,
  ident: "SAX",
  elapsedSeconds: 2_340,
  fuel: { ...FIX.fuel, plannedOnBoard: 7_150 },
  fuelReport: { actualOnBoard: 7_020, reportedAt: "2026-11-02T14:05:00.000Z" },
};

const BELOW_MINIMUM_FIX: PlannedRouteFix = {
  ...FIX,
  ordinal: 5,
  ident: "ARD",
  elapsedSeconds: 3_060,
  fuel: { ...FIX.fuel, plannedOnBoard: 6_440, minimumOnBoard: 2_000 },
  fuelReport: { actualOnBoard: 1_500, reportedAt: "2026-11-02T14:35:00.000Z" },
};

function routeFix(ordinal: number, ident: string, stage: string, altitude: number, elapsedMinutes: number) {
  return {
    ...FIX,
    ordinal,
    ident,
    stage,
    altitude,
    elapsedSeconds: elapsedMinutes * 60,
    distanceNm: ordinal === 0 ? 0 : 40,
    viaAirway: ordinal === 0 ? null : "DCT",
    fuel: { ...FIX.fuel, plannedOnBoard: 9_000 - ordinal * 250 },
  };
}

const BOSTON_TO_PHILADELPHIA: PlannedRouteFix[] = [
  routeFix(0, "KBOS", "CLB", 20, 0),
  routeFix(1, "BLZZR", "CLB", 9_000, 4),
  routeFix(2, "TOC", "CLB", 33_000, 18),
  routeFix(3, "CMK", "CRZ", 33_000, 30),
  routeFix(4, "SAX", "CRZ", 33_000, 39),
  routeFix(5, "ARD", "CRZ", 35_000, 45),
  routeFix(6, "TOD", "CRZ", 35_000, 51),
  routeFix(7, "DQO", "DSC", 11_000, 62),
  routeFix(8, "KPHL", "DSC", 36, 71),
];

const LONGEST_FIGURES: PlannedRouteFix[] = [
  {
    ...routeFix(0, "5430N03000W", "CRZ", 11_900, 628),
    viaAirway: "OBOK3W",
    distanceNm: 3_421,
    fuel: { ...FIX.fuel, plannedOnBoard: 105_300, minimumOnBoard: 2_000, used: 102_400 },
    fuelReport: { actualOnBoard: 1_500, reportedAt: "2026-11-02T14:35:00.000Z" },
    wind: { direction: 254, speed: 103, levels: [] },
  },
  {
    ...routeFix(1, "5330N04000W", "CRZ", 12_900, 688),
    viaAirway: "OBOK3W",
    distanceNm: 3_421,
    fuel: { ...FIX.fuel, plannedOnBoard: 104_300, used: 103_400 },
    wind: { direction: 254, speed: 103, levels: [] },
  },
];

const UNREPORTED_LONGEST_FIGURES = LONGEST_FIGURES.map((fix) => ({ ...fix, fuelReport: null }));

const WIDTHS_WHERE_COLUMNS_JOIN = [CARD_WIDTHS.phone, 410, 476, 546, 622];

const RUNWAYS_ASSIGNED: RouteEndpoints = {
  departure: { icao: "KBOS", runway: "22L" },
  destination: { icao: "KPHL", runway: "27R" },
};

const NO_RUNWAYS: RouteEndpoints = {
  departure: { icao: "KBOS", runway: null },
  destination: { icao: "KPHL", runway: null },
};

const meta = {
  title: "Current flight/Documents/Nav log/Fixes",
  component: NavLog,
  decorators: [atWidth(960)],
  args: {
    insights: buildFixInsights([FIX]),
    endpoints: null,
    expectedTakeoffTime: new Date("2026-11-02T13:00:00Z"),
    loadedTakeoffFuelKg: null,
    selectedOrdinal: null,
    onSelect: fn(),
    canReportFuel: false,
    takeoffTime: null,
    onReportFuel: fn(async () => {}),
  },
  parameters: {
    docs: {
      description: {
        component:
          "The flight plan's fixes in flown order. Time over each fix (ETO) sits above the time from takeoff (ETE), counted from the planned takeoff until the aircraft is airborne and from the real one after. The actual fuel on board (AFOB) and burn (ABRN) sit above the plan's (EFOB, PBRN). Clicking a fix's name opens the rest of its figures below it.",
      },
    },
  },
} satisfies Meta<typeof NavLog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BeforeCruise: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "Before cruise, with nothing reported, AFOB and ABRN read as a muted dash over the plan's EFOB and PBRN, and the expanded row has no report button.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const row = within(canvas.getByRole("button", { name: "CMK" }).closest("tr") as HTMLElement);

    await expect(row.getByText("13:30")).toBeVisible();
    await expect(row.getByText("0:30")).toBeVisible();
    await expect(row.getByText("8.05")).toBeVisible();
    await expect(row.getByText("3.55")).toBeVisible();
    await expect(row.getAllByText("—", { exact: false }).length).toBeGreaterThanOrEqual(2);

    await userEvent.click(canvas.getByRole("button", { name: "CMK" }));

    await expect(canvas.queryByRole("button", { name: /actual fuel/ })).toBeNull();
  },
};

export const ReportingInCruise: Story = {
  args: { canReportFuel: true },
  parameters: {
    docs: {
      description: {
        story:
          "In cruise, every row's AFOB is a field: pointing at it outlines it like an input, and clicking it opens the actual fuel modal for that fix without expanding the row. The expanded row keeps its Report button too.",
      },
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("columnheader", { name: "AFOB t EFOB" })).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: /^Report actual fuel at CMK:/ }));

    await waitFor(() => expect(within(document.body).getByRole("dialog")).toBeVisible());

    const dialog = within(within(document.body).getByRole("dialog"));

    await userEvent.type(dialog.getByRole("spinbutton", { name: "Fuel on board" }), "7.95");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(args.onReportFuel).toHaveBeenCalledWith(3, { actualOnBoard: 7_950, reportedAt: expect.any(Date) }),
    );
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
    await expect(canvas.getByRole("button", { name: "CMK" })).toHaveAttribute("aria-expanded", "false");
  },
};

export const ReportedAfterCruise: Story = {
  args: { insights: buildFixInsights([FIX, REPORTED_FIX, BELOW_MINIMUM_FIX]) },
  parameters: {
    docs: {
      description: {
        story:
          "After the flight, the figures saved during cruise read above the plan's: pale amber below it, and red with a warning icon below minimum fuel. Without a final loadsheet, ABRN counts from the plan's takeoff fuel (EFOB plus PBRN). A fix's expanded row also shows the time its figure was read.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const reported = within(canvas.getByRole("button", { name: "SAX" }).closest("tr") as HTMLElement);

    await expect(reported.getByText("7.02")).toHaveClass("text-amber-800");
    await expect(reported.getByText("7.15")).toBeVisible();
    await expect(reported.getByText("3.68")).toBeVisible();

    const warning = canvas.getByRole("img", { name: "Below minimum fuel" });

    await expect(warning.parentElement).toHaveClass("text-red-700");
    await expect(warning.parentElement).toHaveTextContent("1.50");

    await userEvent.click(canvas.getByRole("button", { name: "SAX" }));

    await expect(canvas.getByText("14:05")).toBeVisible();

    const report = within(canvasElement.querySelector("#nav-log-fix-4") as HTMLElement);

    await expect(report.getByText(/0\.13/)).toHaveClass("text-amber-800");
    await expect(report.queryByRole("button", { name: /actual fuel/ })).toBeNull();
    await expect(report.getByText("14:05").closest("dl")?.parentElement?.children).toHaveLength(1);
  },
};

const WITH_WIND_LEVELS: PlannedRouteFix = {
  ...FIX,
  altitude: 34_000,
  oat: -45,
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

export const UnfoldedWithWindLevels: Story = {
  args: { insights: buildFixInsights([WITH_WIND_LEVELS]) },
  parameters: {
    docs: {
      description: {
        story:
          "An unfolded fix reads like the fix card: its figures in the card's columns, the FIR with its name, and the wind and temperature by level in the card's table, highest first, split into two side by side when the row has room. The fix's planned level, FL340, is shaded and marked plan; the halves keep the same row height though the second is a row shorter.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await userEvent.click(canvas.getByRole("button", { name: "CMK" }));

    await expect(await canvas.findByText("SHANWICK OCEANIC")).toBeVisible();

    const detail = canvasElement.querySelector("#nav-log-fix-3") as HTMLElement;
    const halves = within(detail).getAllByRole("table");

    await expect(
      halves.map((half) =>
        within(half)
          .getAllByRole("rowheader")
          .map((level) => level.textContent),
      ),
    ).toEqual([
      ["FL380", "FL340plan", "FL300", "FL240"],
      ["FL180", "10,000ft", "0ft"],
    ]);

    const planned = within(halves[0]).getByRole("rowheader", { name: "FL340 plan" }).closest("tr") as HTMLElement;
    const rowHeight = (half: HTMLElement) =>
      (half.querySelector(":scope > tbody > tr") as HTMLElement).getBoundingClientRect().height;

    await expect(planned).toHaveTextContent("284/70");
    await expect(planned).toHaveClass("bg-indigo-50");
    await expect(halves[1].getBoundingClientRect().top).toBe(halves[0].getBoundingClientRect().top);
    await expect(rowHeight(halves[1])).toBe(rowHeight(halves[0]));
  },
};

export const AfterFinalLoadsheet: Story = {
  args: { insights: buildFixInsights([FIX, REPORTED_FIX]), loadedTakeoffFuelKg: 11_000 },
  parameters: {
    docs: {
      description: {
        story:
          "Once boarding is finished, ABRN counts down from the final loadsheet's takeoff fuel (block fuel less taxi) instead of the plan's.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const reported = within(within(canvasElement).getByRole("button", { name: "SAX" }).closest("tr") as HTMLElement);

    await expect(reported.getByText("3.98")).toBeVisible();
  },
};

export const TimesAddUp: Story = {
  args: {
    insights: buildFixInsights([{ ...FIX, ordinal: 0, ident: "DF999", elapsedSeconds: 150 }]),
    expectedTakeoffTime: new Date("2026-11-02T13:00:40Z"),
  },
  parameters: {
    docs: {
      description: {
        story:
          "A fix 2.5 minutes after a takeoff at 13:00:40 reads 13:03z over 0:03: ETO is the takeoff minute plus the ETE as shown, so the two lines always add up.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const row = within(within(canvasElement).getByRole("button", { name: "DF999" }).closest("tr") as HTMLElement);

    await expect(row.getByText("13:03")).toBeVisible();
    await expect(row.getByText("0:03")).toBeVisible();
  },
};

export const SizedToItsFigures: Story = {
  args: { insights: buildFixInsights(BOSTON_TO_PHILADELPHIA), endpoints: RUNWAYS_ASSIGNED, sizing: "content" },
  render: (args) => (
    <div className="w-max max-w-full">
      <NavLog {...args} />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "In the briefing's drawer the table sets its own width from its figures, so a short route leaves no empty band after the fix names. Columns then join on the screen's width instead of the table's. An expanded row wraps its details to that width rather than widening the table.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const table = canvas.getByRole("table");

    await document.fonts.ready;

    const width = table.getBoundingClientRect().width;

    await expect(width).toBeLessThan(640);

    await userEvent.click(canvas.getByRole("button", { name: "CMK" }));

    await expect(canvas.getByRole("button", { name: "CMK" })).toHaveAttribute("aria-expanded", "true");
    await expect(table.getBoundingClientRect().width).toBe(width);
  },
};

export const WholeRoute: Story = {
  args: { insights: buildFixInsights(BOSTON_TO_PHILADELPHIA), endpoints: RUNWAYS_ASSIGNED, selectedOrdinal: 3 },
  parameters: {
    docs: {
      description: {
        story:
          "A whole flight plan with both runways assigned: the airports read with their runway (KBOS22L, KPHL27R), the top of climb and top of descent rows are shaded in place of stage headings, the fix where the plan starts a step climb in cruise carries (S/C), Dist reads the distance flown over the leg's own distance, and clicking anywhere on a row expands it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("button", { name: "KBOS22L" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "KPHL27R" })).toBeVisible();

    await expect(canvas.queryAllByRole("rowheader")).toHaveLength(0);

    const shade = (name: string) =>
      getComputedStyle(canvas.getByRole("button", { name }).closest("tr") as Element).backgroundColor;
    const plain = shade("BLZZR");

    await expect(shade("(TOC)")).not.toBe(plain);
    await expect(shade("(TOD)")).toBe(shade("(TOC)"));
    await expect(shade("DQO")).toBe(plain);

    const cmk = canvas.getByRole("button", { name: "CMK" });
    const cmkDistance = within(cmk.closest("tr") as HTMLElement)
      .getByText("120")
      .closest("td") as HTMLElement;

    await expect(canvas.getByRole("columnheader", { name: "Dist nm Leg" })).toBeVisible();
    await expect(cmkDistance).toHaveTextContent("12040");

    await userEvent.click(within(cmk.closest("tr") as HTMLElement).getByText("0:30"));
    await expect(cmk).toHaveAttribute("aria-expanded", "true");

    await userEvent.click(within(cmk.closest("tr") as HTMLElement).getByText("0:30"));
    await expect(cmk).toHaveAttribute("aria-expanded", "false");

    const stepClimb = canvas.getByText("Step climb to FL350");

    await expect(stepClimb.closest("td")).toHaveTextContent("SAX");
    await expect(canvas.getAllByText("(S/C)")).toHaveLength(1);
  },
};

export const NoRunwayAssigned: Story = {
  args: { insights: buildFixInsights(BOSTON_TO_PHILADELPHIA), endpoints: NO_RUNWAYS },
  parameters: {
    docs: {
      description: { story: "Before a runway is assigned, each airport reads as its ICAO code alone." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("button", { name: "KBOS" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "KPHL" })).toBeVisible();
  },
};

export const OnPhone: Story = {
  args: { insights: buildFixInsights(BOSTON_TO_PHILADELPHIA), endpoints: RUNWAYS_ASSIGNED, canReportFuel: true },
  decorators: [atWidth(CARD_WIDTHS.phone)],
  parameters: {
    docs: {
      description: {
        story:
          "In the side panel on a phone the table keeps the fix, altitude, time and planned fuel, and leaves the rest to the expanded row, so it never scrolls sideways.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const table = within(canvasElement).getByRole("table");

    await expect(table.scrollWidth).toBeLessThanOrEqual(CARD_WIDTHS.phone);
    await expect(within(canvasElement).queryByRole("columnheader", { name: "Wind" })).toBeNull();
  },
};

export const LongestFiguresAtEveryWidth: Story = {
  decorators: [atWidth(800)],
  render: (args) => (
    <div className="flex flex-col gap-4">
      {WIDTHS_WHERE_COLUMNS_JOIN.flatMap((width) => [
        <div key={`${width}-reporting`} data-width={width} style={{ width }}>
          <NavLog {...args} insights={buildFixInsights(LONGEST_FIGURES)} canReportFuel={true} />
        </div>,
        <div key={`${width}-planned`} data-width={width} style={{ width }}>
          <NavLog {...args} insights={buildFixInsights(UNREPORTED_LONGEST_FIGURES)} canReportFuel={false} />
        </div>,
      ])}
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "The longest figures a plan carries (an oceanic position with a step climb, a ten-hour time, three-figure fuel loads and burns, a reported figure below minimum), with and without a report, just above each width where a column joins. None of them scrolls sideways.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const overflowing = [...canvasElement.querySelectorAll<HTMLElement>("[data-width]")]
      .map((frame) => ({
        width: frame.dataset.width,
        table: within(frame).getByRole("table"),
        room: frame.clientWidth,
      }))
      .filter(({ table, room }) => table.scrollWidth > room)
      .map(({ width, table }) => `${width}: ${table.scrollWidth}`);

    await expect(overflowing).toEqual([]);
  },
};
