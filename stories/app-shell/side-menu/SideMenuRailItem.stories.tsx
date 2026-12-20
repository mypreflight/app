import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { LuBookOpen, LuInbox, LuNavigation, LuPlane } from "react-icons/lu";
import { expect, fn, userEvent, within } from "storybook/test";
import { SideMenuRailItem } from "~/shared/ui/SideMenu/SideMenuRailItem";

const meta = {
  title: "App shell/Side menu/Rail item",
  component: SideMenuRailItem,
  args: {
    label: "Logbook",
    icon: LuBookOpen,
    to: "/flight-history",
    isOpen: false,
    onClick: fn(),
  },
  argTypes: {
    icon: { control: false },
  },
  decorators: [
    (Story) => (
      <div className="flex w-16 flex-col items-center gap-1 py-2">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "One place on the side menu's rail: an icon over its name. The place the page belongs to is filled. A place with a panel names it as the element it controls and says whether it is shown, so choosing the open place again reads as hiding or showing its panel. A place with nowhere to go, such as the flight place with no flight ahead, is dimmed and says why on hover.",
      },
    },
  },
} satisfies Meta<typeof SideMenuRailItem>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Idle: Story = {
  parameters: { docs: { description: { story: "Another place, a link to its main page." } } },
  play: async ({ canvasElement, args }) => {
    const link = within(canvasElement).getByRole("link", { name: "Logbook" });
    await expect(link).toHaveAttribute("href", "/flight-history");
    await expect(link).not.toHaveAttribute("aria-current");
    await userEvent.click(link);
    await expect(args.onClick).toHaveBeenCalled();
  },
};

export const OpenWithItsPanel: Story = {
  args: { isOpen: true, controls: "side-menu-panel", isExpanded: true },
  parameters: { docs: { description: { story: "The place the page is in, with its panel shown." } } },
  play: async ({ canvasElement }) => {
    const link = within(canvasElement).getByRole("link", { name: "Logbook" });
    await expect(link).toHaveAttribute("aria-current", "page");
    await expect(link).toHaveAttribute("aria-controls", "side-menu-panel");
    await expect(link).toHaveAttribute("aria-expanded", "true");
  },
};

export const OpenWithItsPanelHidden: Story = {
  args: { isOpen: true, controls: "side-menu-panel", isExpanded: false },
  parameters: { docs: { description: { story: "The pilot hid the panel; choosing the place shows it again." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link", { name: "Logbook" })).toHaveAttribute(
      "aria-expanded",
      "false",
    );
  },
};

export const WithWaitingWork: Story = {
  args: { label: "Reviews", icon: LuInbox, to: "/delays", badge: 5 },
  parameters: { docs: { description: { story: "Five reviews wait, counted on the icon." } } },
  play: async ({ canvasElement }) => {
    await expect(within(within(canvasElement).getByRole("link")).getByText("5")).toBeVisible();
  },
};

export const TheCurrentFlight: Story = {
  args: { label: "Flight", icon: LuNavigation, to: "/track/flight", isOpen: true },
  parameters: {
    docs: {
      description: {
        story: "The Flight place while the pilot is checked in, open on the flight page. The top bar names the flight.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("link", { name: "Flight" })).toHaveAttribute("aria-current", "page");
  },
};

export const NowhereToGo: Story = {
  args: { label: "Flight", icon: LuPlane, to: null, unavailableReason: "No current or next flight" },
  parameters: { docs: { description: { story: "A pilot with no flight checked in and none ahead." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.queryByRole("link")).toBeNull();
    await expect(canvas.getByText("Flight").closest("[aria-disabled]")).toHaveAttribute(
      "title",
      "No current or next flight",
    );
  },
};
