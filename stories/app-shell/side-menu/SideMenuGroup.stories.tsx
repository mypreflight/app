import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { LuClipboardList, LuMap } from "react-icons/lu";
import { expect, within } from "storybook/test";
import { SideMenuGroup } from "~/shared/ui/SideMenu/SideMenuGroup";
import { SideMenuRow } from "~/shared/ui/SideMenu/SideMenuRow";

const meta = {
  title: "App shell/Side menu/Group",
  component: SideMenuGroup,
  args: {
    children: null,
  },
  argTypes: {
    children: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="flex w-48 flex-col gap-4">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "A list of side menu rows, the unit every panel is built from. A labelled group puts its label above the list as a heading that names it, so a screen reader can move between a panel's groups by heading and hears each list by name; an unlabelled group, such as a flight's Briefing and Tracking, is a plain list. Groups sit 1rem apart in a panel.",
      },
    },
  },
} satisfies Meta<typeof SideMenuGroup>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Labelled: Story = {
  args: {
    label: "Records",
    children: (
      <>
        <SideMenuRow label="Timesheet" to="/track/flight/tracking?document=timesheet" isCurrent={false} />
        <SideMenuRow label="Activity log" to="/track/flight/tracking?document=activity" isCurrent={true} />
        <SideMenuRow label="Delay report" to="/track/flight/tracking?document=delay" isCurrent={false} />
      </>
    ),
  },
  parameters: { docs: { description: { story: "A flight's records, with its activity log open." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 3, name: "Records" })).toBeVisible();
    const list = within(canvas.getByRole("list", { name: "Records" }));
    await expect(list.getAllByRole("listitem")).toHaveLength(3);
    await expect(list.getByRole("link", { current: "page" })).toHaveTextContent("Activity log");
  },
};

export const Unlabelled: Story = {
  args: {
    children: (
      <>
        <SideMenuRow label="Briefing" icon={LuClipboardList} to="/track/flight/briefing" isCurrent={false} />
        <SideMenuRow label="Tracking" icon={LuMap} to="/track/flight/tracking" isCurrent={true} />
      </>
    ),
  },
  parameters: { docs: { description: { story: "A flight's two views, which need no label." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("heading")).toBeNull();
    await expect(within(canvas.getByRole("list")).getAllByRole("listitem")).toHaveLength(2);
  },
};
