import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { UserRole } from "~/features/user/model/user.model";
import { MorePage } from "~/shared/ui/MorePage/MorePage";
import { profileGroups } from "~/shared/ui/MorePage/profileGroups";
import { signedInAs } from "../support/auth";

const meta = {
  title: "App shell/Profile page",
  component: MorePage,
  globals: { viewport: { value: "mobile1", isRotated: false } },
  args: {
    groups: profileGroups(UserRole.CabinCrew, { postcards: 1, dataChanges: 0 }),
  },
  argTypes: {
    groups: { control: false },
  },
  decorators: [signedInAs(UserRole.CabinCrew)],
  parameters: {
    docs: {
      description: {
        component:
          "The Profile tab's page on a phone (`/me`), which holds what the side menu and the account menu hold from `md` up: the account settings, then the pages of each place in the side menu's names (a pilot's Airports, Logbook and Postcards; Operations' Flights, Reviews, Census and Catalogue), the theme switch and Sign out. Its groups come from the same lists as the side menu's panels (`profileGroups`), so the two never drift apart. Pages the bottom tabs already lead to aren't repeated.",
      },
    },
  },
} satisfies Meta<typeof MorePage>;

export default meta;

type Story = StoryObj<typeof meta>;

function groups(canvasElement: HTMLElement): string[] {
  return within(canvasElement)
    .getAllByRole("heading", { level: 2 })
    .map((heading) => heading.textContent ?? "");
}

export const CabinCrew: Story = {
  parameters: { docs: { description: { story: "A pilot with one new postcard." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(groups(canvasElement)).toEqual(["Settings", "Airports", "Logbook", "Postcards", "Theme"]);
    await expect(canvas.getByRole("link", { name: "Account" })).toHaveAttribute("href", "/me/account");
    await expect(canvas.getByRole("link", { name: "Album 1" })).toHaveAttribute("href", "/my-postcards");
    await expect(canvas.getByRole("group", { name: "Theme" })).toBeVisible();
    await expect(canvas.getByRole("link", { name: "Sign out" })).toHaveAttribute("href", "/sign-out");
  },
};

export const Operations: Story = {
  args: { groups: profileGroups(UserRole.Operations, { postcards: 0, dataChanges: 2 }) },
  decorators: [signedInAs(UserRole.Operations)],
  parameters: { docs: { description: { story: "Operations, with two data changes waiting." } } },
  play: async ({ canvasElement }) => {
    await expect(groups(canvasElement)).toEqual(["Settings", "Flights", "Reviews", "Census", "Catalogue", "Theme"]);
    await expect(within(canvasElement).getByRole("link", { name: "Data changes 2" })).toBeVisible();
  },
};

export const Admin: Story = {
  args: { groups: profileGroups(UserRole.Admin, { postcards: 0, dataChanges: 0 }) },
  decorators: [signedInAs(UserRole.Admin)],
  parameters: { docs: { description: { story: "An Admin's tabs hold everything else, so only Settings remains." } } },
  play: async ({ canvasElement }) => {
    await expect(groups(canvasElement)).toEqual(["Settings", "Theme"]);
  },
};
