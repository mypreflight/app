import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { MapContainer } from "react-leaflet";
import { expect, fn, userEvent, within } from "storybook/test";
import { GroundMoveHandle } from "~/features/ground-detail/components/GroundMoveHandle";
import { describeMove } from "~/features/ground-detail/model/calculation/groundGeometry.calculation";
import type { GroundPosition } from "~/features/ground-detail/model/groundDetail.model";
import { warsawItem } from "../../../fixtures/groundDetail";

const onMove = fn<(lines: GroundPosition[][]) => void>();
const holdingPoint = warsawItem("node/31723891");

const meta = {
  title: "Operations/Airports/Ground detail/Move handle",
  component: GroundMoveHandle,
  decorators: [
    (Story) => (
      <MapContainer
        center={[52.1702, 20.9485]}
        zoom={16}
        zoomControl={false}
        attributionControl={false}
        className="h-80 w-[40rem] rounded-xl"
      >
        <Story />
      </MapContainer>
    ),
  ],
  args: { label: holdingPoint.label, lines: holdingPoint.lines, onMove },
  parameters: {
    docs: {
      description: {
        component:
          "The handle in the middle of the element picked. Dragging it moves the whole element, and so do the arrow keys while it has the focus: 1 m a press, 10 m with Shift.",
      },
    },
  },
} satisfies Meta<typeof GroundMoveHandle>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Nudged: Story = {
  parameters: { docs: { description: { story: "Moved with the arrow keys." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    canvas.getByRole("button", { name: `Move ${holdingPoint.label}` }).focus();

    await userEvent.keyboard("{ArrowRight}");
    await expect(describeMove(holdingPoint.lines, onMove.mock.lastCall?.[0] ?? [])).toBe("1.0 m east");

    await userEvent.keyboard("{Shift>}{ArrowUp}{/Shift}");
    await expect(describeMove(holdingPoint.lines, onMove.mock.lastCall?.[0] ?? [])).toBe("10.0 m north");
  },
};
