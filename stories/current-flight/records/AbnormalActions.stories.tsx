import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { AbnormalActions } from "~/features/flight/components/Briefing/AbnormalActions";

const onCancel = fn();

const meta = {
  title: "Current flight/Records/Abnormal actions",
  component: AbnormalActions,
  args: {
    canDeclareEmergency: true,
    canReportDiversion: true,
    onDeclareEmergency: fn(),
    onReportDiversion: fn(),
    cancel: null,
    stacked: false,
  },
  argTypes: {
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The actions for when a flight doesn't go to plan, the same buttons wherever the flight page puts them. Declare emergency and Report diversion open their forms, and only between off-block and on-block; hovering one that is closed says when it opens. On a phone they end the records strip in a row with Cancel flight; from `md` up they stand one over the other at the end of the bottom bar (`stacked`), and Cancel flight is a row of the side menu's flight panel instead.",
      },
    },
  },
} satisfies Meta<typeof AbnormalActions>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InARow: Story = {
  args: { cancel: { isPossible: true, onCancel } },
  parameters: { docs: { description: { story: "In flight, on a phone, for the captain." } } },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    await userEvent.click(canvas.getByRole("button", { name: "Declare emergency" }));
    await expect(args.onDeclareEmergency).toHaveBeenCalled();
    await userEvent.click(canvas.getByRole("button", { name: "Cancel flight" }));
    await expect(onCancel).toHaveBeenCalled();
  },
};

export const Stacked: Story = {
  args: { stacked: true },
  decorators: [
    (Story) => (
      <div className="grid h-15 w-46">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: { description: { story: "At the end of the bottom bar: one column, two rows filling its height." } },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const declare = canvas.getByRole("button", { name: "Declare emergency" }).getBoundingClientRect();
    const report = canvas.getByRole("button", { name: "Report diversion" }).getBoundingClientRect();
    await expect(Math.round(declare.width)).toBe(Math.round(report.width));
    await expect(report.top).toBeGreaterThan(declare.bottom - 1);
    await expect(canvas.queryByRole("button", { name: "Cancel flight" })).toBeNull();
    await userEvent.click(canvas.getByRole("button", { name: "Report diversion" }));
    await expect(args.onReportDiversion).toHaveBeenCalled();
  },
};

export const BeforeOffBlock: Story = {
  args: { canDeclareEmergency: false, canReportDiversion: false, stacked: true },
  decorators: [
    (Story) => (
      <div className="grid h-15 w-46">
        <Story />
      </div>
    ),
  ],
  parameters: { docs: { description: { story: "Checked in: both wait for off-block and say so on hover." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const declare = canvas.getByRole("button", { name: "Declare emergency" });
    await expect(declare).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Report diversion" })).toBeDisabled();
    await userEvent.hover(declare.parentElement as HTMLElement);
    await expect(
      await within(canvasElement.ownerDocument.body).findAllByText("Available only between off-block and on-block."),
    ).not.toHaveLength(0);
  },
};

export const CancelClosed: Story = {
  args: { canDeclareEmergency: false, canReportDiversion: false, cancel: { isPossible: false, onCancel } },
  parameters: { docs: { description: { story: "After landing nothing is open." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Cancel flight" })).toBeDisabled();
  },
};
