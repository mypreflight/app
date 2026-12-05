import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { NavLog } from "~/features/route/components/NavLog/NavLog";
import type { RouteEndpoints } from "~/features/route/lib/filedRoute";
import { buildFixInsights } from "~/features/route/lib/routeInsights";
import type { PlannedRouteFix } from "~/features/route/model";
import { atWidth, CARD_WIDTHS } from "../support/frames";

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

const RUNWAYS_ASSIGNED: RouteEndpoints = {
  departure: { icao: "KBOS", runway: "22L" },
  destination: { icao: "KPHL", runway: "27R" },
};

const NO_RUNWAYS: RouteEndpoints = {
  departure: { icao: "KBOS", runway: null },
  destination: { icao: "KPHL", runway: null },
};

const meta = {
  title: "Maps/Nav log",
  component: NavLog,
  decorators: [atWidth(960)],
  args: {
    insights: buildFixInsights([FIX]),
    endpoints: null,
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
          "The flight plan's fixes in flown order. Clicking a fix's name opens the rest of its figures below it.",
      },
    },
  },
} satisfies Meta<typeof NavLog>;

export default meta;
type Story = StoryObj<typeof meta>;

export const BeforeCruise: Story = {
  parameters: {
    docs: {
      description: { story: "Before cruise, with nothing reported, there is no Actual column and no button." },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.queryByRole("columnheader", { name: "Actual t" })).toBeNull();

    await userEvent.click(canvas.getByRole("button", { name: "CMK" }));

    await expect(canvas.queryByRole("button", { name: /actual fuel/ })).toBeNull();
  },
};

export const ReportingInCruise: Story = {
  args: { canReportFuel: true },
  parameters: {
    docs: {
      description: { story: "In cruise, a fix's expanded row has the button that opens the actual fuel modal." },
    },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("columnheader", { name: "Actual t" })).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "CMK" }));
    await userEvent.click(canvas.getByRole("button", { name: "Report actual fuel at CMK" }));

    await waitFor(() => expect(within(document.body).getByRole("dialog")).toBeVisible());

    const dialog = within(within(document.body).getByRole("dialog"));

    await userEvent.type(dialog.getByRole("spinbutton", { name: "Fuel on board" }), "7.95");
    await userEvent.click(dialog.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(args.onReportFuel).toHaveBeenCalledWith(3, { actualOnBoard: 7_950, reportedAt: expect.any(Date) }),
    );
    await waitFor(() => expect(within(document.body).queryByRole("dialog")).toBeNull());
  },
};

export const ReportedAfterCruise: Story = {
  args: { insights: buildFixInsights([FIX, REPORTED_FIX, BELOW_MINIMUM_FIX]) },
  parameters: {
    docs: {
      description: {
        story:
          "After the flight, the figures saved during cruise read beside the plan: pale amber below it, and red with a warning icon below minimum fuel. A fix's expanded row also shows the time its figure was read.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("columnheader", { name: "Actual t" })).toBeVisible();
    await expect(canvas.getByRole("cell", { name: "7.02" })).toHaveClass("text-amber-800");

    const warning = canvas.getByRole("img", { name: "Below minimum fuel" });

    await expect(warning.closest("td")).toHaveClass("text-red-700");
    await expect(warning.closest("td")).toHaveTextContent("1.50");

    await userEvent.click(canvas.getByRole("button", { name: "SAX" }));

    await expect(canvas.getByText("14:05")).toBeVisible();
  },
};

export const WholeRoute: Story = {
  args: { insights: buildFixInsights(BOSTON_TO_PHILADELPHIA), endpoints: RUNWAYS_ASSIGNED, selectedOrdinal: 3 },
  parameters: {
    docs: {
      description: {
        story:
          "A whole flight plan with both runways assigned: the airports read with their runway (KBOS22L, KPHL27R), the fixes sit under Climb, Cruise and Descend, and the fix where the plan starts a step climb in cruise carries (S/C).",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByRole("button", { name: "KBOS22L" })).toBeVisible();
    await expect(canvas.getByRole("button", { name: "KPHL27R" })).toBeVisible();

    const stages = canvas.getAllByRole("rowheader").map((header) => header.textContent);

    await expect(stages).toEqual(["Climb", "Cruise", "Descend"]);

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
