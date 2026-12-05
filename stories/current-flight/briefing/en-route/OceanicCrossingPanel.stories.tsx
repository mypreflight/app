import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { OceanicCrossingPanel } from "~/features/route/components/OceanicCrossingPanel";
import { natBriefing } from "../../../fixtures/briefing";
import { atWidth } from "../../../support/frames";

const meta = {
  title: "Current flight/Briefing/En route/Oceanic crossing",
  component: OceanicCrossingPanel,
  decorators: [atWidth(480)],
  args: { crossing: natBriefing.oceanicCrossing, fixes: natBriefing.route.fixes },
  parameters: {
    docs: {
      description: {
        component:
          "In the en-route briefing and the route documents of a flight that crosses the North Atlantic: the track the plan flies, then the whole track message with that track shaded.",
      },
    },
  },
} satisfies Meta<typeof OceanicCrossingPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

function marked(element: Element): (string | null)[] {
  return [...element.querySelectorAll("mark")].map((mark) => mark.textContent);
}

export const OnTrackE: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "LH82 enters track E at MALOT at FL360 and climbs to FL370 at 54N020W. Those two of the track's seven levels are marked, in the track's own figures and on its row of the message, without moving the row's levels out of line with the rows around it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const rows = within(canvasElement).getAllByRole("row");
    const rowOf = (identifier: string) => rows.find((row) => row.firstElementChild?.textContent === identifier);

    await expect(marked(canvasElement)).toEqual(["360 plan", "370 plan", "360 plan", "370 plan"]);
    await expect(marked(rowOf("E") as Element)).toEqual(["360 plan", "370 plan"]);
    await expect(marked(rowOf("D") as Element)).toEqual([]);
    await expect(rowOf("E")?.lastElementChild?.textContent).toBe("FL340 · 350 · 360 plan · 370 plan · 380 · 390 · 400");

    const levelsEnd = (identifier: string) => {
      const range = document.createRange();
      range.selectNodeContents(rowOf(identifier)?.lastElementChild as Node);

      return range.getBoundingClientRect().right;
    };

    await expect(levelsEnd("E")).toBe(levelsEnd("D"));
  },
};
