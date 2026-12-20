import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { LuBan, LuClipboardList, LuInbox } from "react-icons/lu";
import { expect, fn, userEvent, within } from "storybook/test";
import { SideMenuRow } from "~/shared/ui/SideMenu/SideMenuRow";

const onClick = fn();

const meta = {
  title: "App shell/Side menu/Row",
  component: SideMenuRow,
  args: {
    label: "Briefing",
    isCurrent: false,
    to: "/track/flight/briefing",
    icon: LuClipboardList,
  },
  argTypes: {
    icon: { control: false },
    state: { control: false },
  },
  decorators: [
    (Story) => (
      <ul className="flex w-48 flex-col gap-0.5">
        <Story />
      </ul>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "One row of a side menu panel, the only row the panels use: a place's pages, a pinned airport (with its IATA code), a flight's views and documents, and Cancel flight. It is a link when it has somewhere to go, a button when it only acts, and dimmed text that says why when it isn't available. The current row is filled and marked as the current page. A count is work waiting there. A row without an icon or code sits tighter, so a list of documents stays short. A row is a list item, so it always sits in a `SideMenuGroup`.",
      },
    },
  },
} satisfies Meta<typeof SideMenuRow>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ALink: Story = {
  parameters: { docs: { description: { story: "A link with an icon." } } },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("link", { name: "Briefing" });
    await expect(link).toHaveAttribute("href", "/track/flight/briefing");
    await expect(link).not.toHaveAttribute("aria-current");
  },
};

export const Current: Story = {
  args: { isCurrent: true },
  parameters: { docs: { description: { story: "The page the pilot is on." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link", { name: "Briefing" })).toHaveAttribute("aria-current", "page");
  },
};

export const WithWaitingWork: Story = {
  args: { label: "Data changes", to: "/data-changes", icon: LuInbox, badge: 2 },
  parameters: { docs: { description: { story: "Two data changes wait for review." } } },
  play: async ({ canvasElement }) => {
    await expect(
      within(within(canvasElement).getByRole("link", { name: /^Data changes/ })).getByText("2"),
    ).toBeVisible();
  },
};

export const NothingWaiting: Story = {
  args: { label: "Data changes", to: "/data-changes", icon: LuInbox, badge: 0 },
  parameters: { docs: { description: { story: "With nothing waiting, no count shows." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link")).toHaveTextContent(/^Data changes$/);
  },
};

export const AnAirportCode: Story = {
  args: { label: "Frankfurt Rhein/Main", code: "FRA", icon: undefined, to: "/airports-library/eddf" },
  parameters: {
    docs: { description: { story: "A pinned airport: its IATA code in a fixed column, its name cut short if long." } },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link")).toHaveTextContent("FRAFrankfurt Rhein/Main");
  },
};

export const ADocument: Story = {
  args: { label: "Timesheet", icon: undefined, to: "/track/flight/tracking?document=timesheet" },
  parameters: { docs: { description: { story: "A document, without an icon, sits tighter." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link", { name: "Timesheet" }).className).toContain("py-1.5");
  },
};

export const Unavailable: Story = {
  args: {
    label: "OFP",
    icon: undefined,
    to: undefined,
    unavailableReason: "Available for flights planned with SimBrief.",
  },
  parameters: { docs: { description: { story: "A document the flight can't have: dimmed, with the reason." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(canvas.getByText("OFP").closest("[aria-disabled]")).toHaveTextContent(
      "OFP, Available for flights planned with SimBrief.",
    );
  },
};

export const AnAction: Story = {
  args: { label: "Cancel flight", icon: LuBan, to: undefined, onClick },
  parameters: { docs: { description: { story: "A row that acts rather than leads somewhere is a button." } } },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole("button", { name: "Cancel flight" }));
    await expect(onClick).toHaveBeenCalled();
  },
};
