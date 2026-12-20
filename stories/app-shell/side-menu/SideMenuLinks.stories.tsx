import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { CENSUS, dataChanges, delayReviews, LOGBOOK } from "~/shared/ui/SideMenu/menuLinks";
import { SideMenuLinks } from "~/shared/ui/SideMenu/SideMenuLinks";
import { onPage } from "../../support/navigation";

const meta = {
  title: "App shell/Side menu/Links",
  component: SideMenuLinks,
  args: {
    links: LOGBOOK,
  },
  decorators: [onPage("/stats")],
  parameters: {
    docs: {
      description: {
        component:
          "A list of side menu rows from a list of links, under its label when it has one (`SideMenuGroup`: a heading naming the list, so a screen reader can move between a panel's groups by heading). The row whose page the pilot is on, or a page inside it, is the current one. The same lists (`menuLinks.ts`) build the side menu's panels and the phone's Profile page, so a page is added to both at once.",
      },
    },
  },
} satisfies Meta<typeof SideMenuLinks>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Logbook: Story = {
  parameters: { docs: { description: { story: "The Logbook, with the pilot on their statistics." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Flight history",
      "Rotations",
      "Aircraft history",
      "Travel log",
      "Statistics",
    ]);
    await expect(canvas.getByRole("link", { current: "page" })).toHaveTextContent("Statistics");
  },
};

export const Labelled: Story = {
  args: { links: CENSUS, label: "Census" },
  decorators: [onPage("/operators/2c0d6a55-6f2f-4a6c-8a8e-2b9c1c3f5e10")],
  parameters: {
    docs: { description: { story: "A labelled group, on one operator's page, which is inside Operators." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 3, name: "Census" })).toBeVisible();
    const list = within(canvas.getByRole("list", { name: "Census" }));
    await expect(list.getAllByRole("listitem")).toHaveLength(2);
    await expect(list.getByRole("link", { current: "page" })).toHaveTextContent("Operators");
  },
};

export const WaitingWork: Story = {
  args: { links: [delayReviews(3), dataChanges(0)] },
  decorators: [onPage("/data-changes")],
  parameters: { docs: { description: { story: "Three delay reports wait; no data changes do." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("link", { name: /^Delay reviews/ })).toHaveTextContent("Delay reviews3");
    await expect(canvas.getByRole("link", { current: "page" })).toHaveTextContent(/^Data changes$/);
  },
};
