import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { ClosurePopupCard } from "~/features/airport/components/Briefing/ClosurePopupCard";
import { between, closure, source } from "../../fixtures/closures";

const meta = {
  title: "Library/Airport briefing/Closure popup",
  component: ClosurePopupCard,
  decorators: [
    (Story) => (
      <div className="w-fit rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
  args: {
    kind: "Taxiway",
    name: "P",
    closures: [
      closure("P", "ATIS E", { ...between("E", "22L"), text: "TWY P CLSD BTN TWY E AND RY 22L" }),
      closure("P", "NOTAM A5502/26", {
        ...between("E", "22L"),
        text: "TWY P BTN TWY E AND RWY 22L CLSD",
        validTo: "2099-03-31T21:00:00.000Z",
      }),
      closure("P", "NOTAM A5505/26", {
        isLimited: true,
        maxWingspan: 36,
        text: "TWY P CLSD TO ACFT WINGSPAN MORE THAN 118FT",
        validTo: "2099-03-31T21:00:00.000Z",
        isEndEstimated: true,
      }),
    ],
    onOpenSource: fn(),
    onClose: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from closed ground on an airport map, by its red pavement or by its letter, and says what is closed, who says so, until when and in which words. The ATIS and a NOTAM that close the same stretch are told together. Where the page shows them, the name of the ATIS or the NOTAM leads to it. Ground nothing closes has no popup. The close button and Escape close it.",
      },
    },
  },
} satisfies Meta<typeof ClosurePopupCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Closed: Story = {
  play: async ({ canvasElement, args }) => {
    const card = within(canvasElement).getByRole("region", { name: "Taxiway P" });
    await expect(card).toHaveFocus();
    await expect(card).toHaveTextContent("Closed between E and runway 22LATIS ETWY P CLSD BTN TWY E AND RY 22L");
    await expect(card).toHaveTextContent("NOTAM A5502/26until 31MAR 2099 21:00zTWY P BTN TWY E AND RWY 22L CLSD");
    await expect(card).toHaveTextContent(
      "Closed to wingspans over 36 mNOTAM A5505/26until 31MAR 2099 21:00z, estimated",
    );
    await userEvent.click(within(card).getByRole("button", { name: "Open NOTAM A5502/26" }));
    await expect(args.onOpenSource).toHaveBeenCalledWith(source("NOTAM A5502/26"));
    await userEvent.keyboard("{Escape}");
    await expect(args.onClose).toHaveBeenCalledTimes(1);
  },
};

export const NothingToOpen: Story = {
  args: { onOpenSource: undefined },
  parameters: {
    docs: { description: { story: "On Tracking and in Operations no ATIS or NOTAM is beside the map to lead to." } },
  },
  play: async ({ canvasElement }) => {
    const card = within(canvasElement).getByRole("region", { name: "Taxiway P" });
    await expect(within(card).getAllByRole("button")).toHaveLength(1);
    await expect(card).toHaveTextContent("NOTAM A5502/26");
  },
};
