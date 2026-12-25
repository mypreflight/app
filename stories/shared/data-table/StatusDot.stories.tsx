import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect } from "storybook/test";
import type { StatusTone } from "~/shared/ui/DataTable/dataTable.model";
import { StatusDot } from "~/shared/ui/DataTable/StatusDot";
import { onCard } from "../../support/frames";

const TONES: StatusTone[] = ["gray", "indigo", "sky", "green", "amber", "red", "hollow"];

function Dots() {
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {TONES.map((tone) => (
        <li key={tone} className="flex items-center gap-2">
          <StatusDot tone={tone} />
          {tone}
        </li>
      ))}
    </ul>
  );
}

const meta = {
  title: "Shared/Data table/Status dot",
  component: Dots,
  decorators: [onCard],
  parameters: {
    docs: {
      description: {
        component:
          "The coloured dot in front of a status. It always sits beside the status in words, so colour never carries it alone.",
      },
    },
  },
} satisfies Meta<typeof Dots>;

export default meta;

type Story = StoryObj<typeof meta>;

export const EveryTone: Story = {
  play: async ({ canvasElement }) => {
    const looks = Array.from(canvasElement.querySelectorAll("li > span"), ({ className }) => className);
    await expect(new Set(looks).size).toBe(TONES.length);
  },
};
