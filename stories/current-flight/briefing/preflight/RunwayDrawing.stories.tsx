import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { RunwayThresholdIllustration } from "~/features/runway/components/RunwayThresholdIllustration";
import type { MarkedRunway } from "~/features/runway/model/calculation/thresholdMarking.calculation";
import { LightingType, SurfaceType } from "~/features/runway/model/runway.model";

const BOSTON: MarkedRunway = {
  designator: "04L",
  width: 46,
  length: 2396,
  displace: 0,
  surfaceType: SurfaceType.Asphalt,
  lightingType: LightingType.HIRL,
};

const RUNWAYS: [string, MarkedRunway][] = [
  ["04L, 46 m, HIRL", BOSTON],
  ["07C, 60 m", { ...BOSTON, designator: "07C", width: 60, length: 4000 }],
  ["31R, 290 m displaced", { ...BOSTON, designator: "31R", width: 61, length: 3048, displace: 290 }],
  ["9, 23 m, MIRL", { ...BOSTON, designator: "9", width: 23, length: 1500, lightingType: LightingType.MIRL }],
  ["18, 30 m, lighting unknown", { ...BOSTON, designator: "18", width: 30, lightingType: LightingType.Unknown }],
  ["25, 18 m, 700 m long", { ...BOSTON, designator: "25", width: 18, length: 700 }],
  [
    "36, grass, unlit",
    { ...BOSTON, designator: "36", width: 30, surfaceType: SurfaceType.Grass, lightingType: LightingType.Unknown },
  ],
  [
    "12, gravel, LIRL",
    { ...BOSTON, designator: "12", width: 23, surfaceType: SurfaceType.Gravel, lightingType: LightingType.LIRL },
  ],
  ["23", { ...BOSTON, designator: "23" }],
  ["56", { ...BOSTON, designator: "56" }],
  ["18R", { ...BOSTON, designator: "18R" }],
];

function Gallery() {
  return (
    <ul className="flex flex-wrap gap-4">
      {RUNWAYS.map(([label, runway]) => (
        <li key={runway.designator} className="flex w-24 flex-col gap-1.5">
          <RunwayThresholdIllustration runway={runway} className="h-32 w-24" />
          <span className="text-xs text-gray-500 dark:text-gray-400">{label}</span>
        </li>
      ))}
    </ul>
  );
}

const meta = {
  title: "Current flight/Briefing/Preflight/Runway drawing",
  component: RunwayThresholdIllustration,
  args: { runway: BOSTON, className: "h-32 w-24" },
  parameters: {
    docs: {
      description: {
        component:
          "The runway tile's drawing: the threshold as painted, looking down the runway from the approach. Its markings come from the runway: as many threshold bars as its width calls for (4 below 23 m, 6, 8, 12, and 16 from 60 m), the designator's digits and its L, C or R, the side stripes, the centreline, an aiming point from 800 m of length, and edge and threshold lights unless the lighting is unknown. A displaced threshold adds the threshold bar and an arrow on the pavement before it. Grass and gravel runways carry no paint. It is decoration: every fact it shows is also written beside it.",
      },
    },
  },
} satisfies Meta<typeof RunwayThresholdIllustration>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Single: Story = {
  parameters: {
    docs: { description: { story: "One drawing at its size in the card: Boston 04L, 46 m wide with HIRL." } },
  },
};

export const EveryMarking: Story = {
  render: () => <Gallery />,
  parameters: {
    docs: {
      description: {
        story: "Widths, lighting, a displaced threshold, unpaved surfaces and every digit.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByRole("listitem")).toHaveLength(RUNWAYS.length);
  },
};
