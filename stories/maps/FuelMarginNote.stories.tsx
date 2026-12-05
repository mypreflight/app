import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { FuelMarginNote } from "~/features/route/components/NavLog/FuelMarginNote";
import { buildFixInsights, summariseFuelMargin } from "~/features/route/lib/routeInsights";
import type { PlannedRouteFix } from "~/features/route/model";
import { atWidth, CARD_WIDTHS } from "../support/frames";

function fix(ordinal: number, ident: string, elapsedMinutes: number, plannedOnBoard: number, minimumOnBoard: number) {
  return {
    ordinal,
    ident,
    latitude: 40,
    longitude: -74,
    altitude: 33_000,
    elapsedSeconds: elapsedMinutes * 60,
    distanceNm: 40,
    trackTrue: null,
    trackMag: null,
    viaAirway: "DCT",
    stage: "CRZ",
    fuel: { flow: null, leg: null, used: null, minimumOnBoard, plannedOnBoard },
    fuelReport: null,
    oat: null,
    isaDeviation: null,
    tropopause: null,
    mora: null,
    fir: null,
    wind: { direction: null, speed: null, levels: [] },
  } satisfies PlannedRouteFix;
}

const TIGHTENING = buildFixInsights([
  fix(0, "BLZZR", 4, 9_800, 2_400),
  fix(1, "CMK", 30, 8_050, 2_150),
  fix(2, "KPHL", 58, 6_260, 1_900),
]);

const FLAT = buildFixInsights([
  fix(0, "TINIK", 25, 46_280, 44_140),
  fix(1, "MALOT", 146, 35_150, 33_010),
  fix(2, "KJFK", 495, 8_085, 5_945),
]);

const NAMES = new Map([
  [0, "BLZZR"],
  [1, "CMK"],
  [2, "KPHL27R"],
]);

const meta = {
  title: "Maps/Fuel margin",
  component: FuelMarginNote,
  decorators: [atWidth(CARD_WIDTHS.desktop)],
  args: {
    margin: summariseFuelMargin(TIGHTENING) ?? (null as never),
    names: NAMES,
    expectedTakeoffTime: new Date("2026-11-02T13:00:00Z"),
    onSelect: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "Above the nav log: the fuel the plan holds above the minimum (ΔFOB) where it is smallest, with a bar that splits that fix's EFOB into MFOB and ΔFOB. Clicking the fix selects it in the nav log and on the map.",
      },
    },
  },
} satisfies Meta<typeof FuelMarginNote>;

export default meta;
type Story = StoryObj<typeof meta>;

export const TightestFix: Story = {
  parameters: {
    docs: { description: { story: "The margin shrinks along the route and is tightest on landing." } },
  },
  play: async ({ args, canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("Tightest ΔFOB")).toBeVisible();
    await expect(canvas.getByText("4.36")).toBeVisible();
    await expect(canvas.getByText("13:58")).toBeVisible();
    await expect(canvas.getByText("1.90 t")).toBeVisible();
    await expect(canvas.getByText("6.26 t")).toBeVisible();

    await userEvent.click(canvas.getByRole("button", { name: "KPHL27R" }));

    await expect(args.onSelect).toHaveBeenCalledWith(2);
  },
};

export const SameAtEveryFix: Story = {
  args: {
    margin: summariseFuelMargin(FLAT) ?? (null as never),
    names: new Map([
      [0, "TINIK"],
      [1, "MALOT"],
      [2, "KJFK04L"],
    ]),
  },
  parameters: {
    docs: {
      description: {
        story: "The plan holds the same margin at every fix, so the bar shows how the fuel on landing splits.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("ΔFOB, the same at every fix")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "KJFK04L" })).toBeVisible();
    await expect(canvas.getByText("2.14")).toBeVisible();
  },
};

export const OnPhone: Story = {
  decorators: [atWidth(CARD_WIDTHS.phone)],
  parameters: {
    docs: { description: { story: "On a phone the fix and its times drop below the figure." } },
  },
};
