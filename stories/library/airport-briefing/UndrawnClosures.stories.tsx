import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { UndrawnClosures } from "~/features/airport/components/Briefing/UndrawnClosures";
import { ClosureExtent, ClosureFacility } from "~/features/airport/model/closure.model";
import { closure, source } from "../../fixtures/closures";

const meta = {
  title: "Library/Airport briefing/Closures not on the map",
  component: UndrawnClosures,
  decorators: [
    (Story) => (
      <div className="relative h-96 w-96 bg-gray-100 dark:bg-gray-800">
        <Story />
      </div>
    ),
  ],
  args: { undrawn: [], unread: [], isMissingNotams: false, insetStart: 12 },
  parameters: {
    docs: {
      description: {
        component:
          "Sits under the layer buttons of the airport map while something is closed that the map can't colour red: a part it can't place, a closure for some traffic only, one whose hours can't be read, a stand or an apron, a name the map doesn't have, and an ATIS or a NOTAM that closes something in words nobody could read. It also says when the NOTAMs could not be loaded. With nothing to say it isn't there.",
      },
    },
  },
} satisfies Meta<typeof UndrawnClosures>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Several: Story = {
  args: {
    undrawn: [
      closure("W", "NOTAM A5503/26", { extent: ClosureExtent.Part }),
      closure("V12", "NOTAM A5504/26", { facility: ClosureFacility.Stand }),
      closure("V14", "NOTAM A5504/26", { facility: ClosureFacility.Stand }),
    ],
    onOpenSource: fn(),
    unread: [source("ATIS K")],
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "3 closures not on the map" }));
    const rows = canvas.getAllByRole("listitem").map((row) => row.textContent);
    await expect(rows).toEqual([
      "Taxiway WClosed in partNOTAM A5503/26",
      "Stands V12, V14ClosedNOTAM A5504/26",
      "ATIS KCloses something the map can't show. Read its text.",
    ]);
    await userEvent.click(canvas.getByRole("button", { name: "Open ATIS K" }));
    await expect(args.onOpenSource).toHaveBeenCalledWith(source("ATIS K"));
  },
};

export const NotamsMissing: Story = {
  args: { isMissingNotams: true },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "NOTAM closures missing" }));
    await expect(canvas.getByRole("listitem")).toBeVisible();
  },
};

export const NothingToSay: Story = {
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).queryByRole("region")).toBeNull();
  },
};
