import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { TafTimelineBar } from "~/features/airport/components/Briefing/TafTimelineBar";
import { tafTimeline } from "~/features/airport/model/calculation/tafTimeline.calculation";
import { decodeTaf } from "~/features/airport/model/mapper/metar.mapper";
import { atWidth } from "../../support/frames";

const ISSUED = new Date("2026-07-08T11:00:00Z");

function timelineOf(content: string) {
  const taf = decodeTaf(content, ISSUED);
  if (taf === null) {
    throw new Error(`Cannot read ${content}`);
  }
  return tafTimeline(taf);
}

const meta = {
  title: "Library/Airport briefing/TAF timeline",
  component: TafTimelineBar,
  decorators: [atWidth(420)],
  args: {
    timeline: timelineOf(
      "EDDF 081100Z 0812/0918 24010KT 9999 FEW035 BECMG 0815/0817 27012KT PROB30 TEMPO 0818/0822 4000 TSRA BKN030CB",
    ),
    now: new Date("2026-07-08T14:20:00Z"),
  },
  parameters: {
    docs: {
      description: {
        component: `
A TAF's validity as a bar of flight categories, with a mark at the present. The forecast row follows the prevailing
conditions (FM replaces them, BECMG changes them from its end); temporary and probable changes get a row each under
it, labelled with their probability, and a thunderstorm is ringed in red. The rows read out as lists for a screen
reader, one period each.
`,
      },
    },
  },
} satisfies Meta<typeof TafTimelineBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const WithAProbableStorm: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("list", { name: "Forecast" })).toBeVisible();
    const chance = canvas.getByRole("list", { name: "30% chance" });
    await expect(within(chance).getByRole("listitem")).toHaveTextContent(/18z to 22z: \w+, thunderstorm$/);
  },
};

export const ChangingFrom: Story = {
  args: {
    timeline: timelineOf(
      "KBOS 081120Z 0812/0918 21010KT P6SM FEW040 FM082000 18008KT 4SM -SHRA BKN025 FM090300 20006KT 2SM BR OVC008 TEMPO 0906/0910 1/2SM FG VV002",
    ),
  },
  parameters: { docs: { description: { story: "FM groups lowering Boston to MVFR, then IFR with temporary fog." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const forecast = within(canvas.getByRole("list", { name: "Forecast" })).getAllByRole("listitem");
    await expect(forecast.map((period) => period.textContent)).toEqual([
      expect.stringMatching(/: VFR$/),
      expect.stringMatching(/: MVFR$/),
      expect.stringMatching(/: IFR$/),
    ]);
    await expect(canvas.getByRole("list", { name: "Temporarily" })).toHaveTextContent(/: LIFR$/);
  },
};
