import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, userEvent, within } from "storybook/test";
import { AccountMenu } from "~/shared/ui/Shell/AccountMenu";

const meta = {
  title: "App shell/Account menu",
  component: AccountMenu,
  args: {
    name: "Rick Doe",
    email: "cabin-crew@example.com",
    discordInviteUrl: "https://discord.gg/example",
    version: "2.173.0",
  },
  decorators: [
    (Story) => (
      <div className="flex h-104 justify-end">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        component:
          "The round button at the right end of the top bar, from `md` up. It carries the user's initials and opens a menu drawn with the side menu's rows: the name and email, Settings, the Discord community, the Light, Dark and Auto theme switch (`ThemeModeSwitch`, shared with the Profile page), What's new with the app version, and Sign out in red. On a phone the same choices live on the Profile page.",
      },
    },
  },
} satisfies Meta<typeof AccountMenu>;

export default meta;

type Story = StoryObj<typeof meta>;

async function open(canvasElement: HTMLElement, name: string) {
  await userEvent.click(within(canvasElement).getByRole("button", { name: `Account menu, ${name}` }));

  return within(canvasElement.ownerDocument.body);
}

function linkOf(menu: ReturnType<typeof within>, name: string | RegExp) {
  return within(menu.getByRole("menuitem", { name })).queryByRole("link") ?? menu.getByRole("menuitem", { name });
}

export const Closed: Story = {
  parameters: { docs: { description: { story: "The initials, with the name for assistive technology." } } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("button", { name: "Account menu, Rick Doe" })).toHaveTextContent("RD");
  },
};

export const Open: Story = {
  parameters: { docs: { description: { story: "Every choice, in the order the menu lists them." } } },
  play: async ({ canvasElement }) => {
    const menu = await open(canvasElement, "Rick Doe");

    await expect(await menu.findByText("cabin-crew@example.com")).toBeVisible();
    await expect(linkOf(menu, "Settings")).toHaveAttribute("href", "/me/account");
    await expect(linkOf(menu, "Discord community")).toHaveAttribute("href", "https://discord.gg/example");
    await expect(menu.getByRole("group", { name: "Theme" })).toBeVisible();
    const whatsNew = linkOf(menu, /^What’s new/);
    await expect(whatsNew).toHaveAttribute("target", "_blank");
    await expect(whatsNew).toHaveTextContent("2.173.0");
    const signOut = linkOf(menu, "Sign out");
    await expect(signOut).toHaveAttribute("href", "/sign-out");
    await expect(signOut.className).toContain("text-red-600");
  },
};

export const WithoutDiscord: Story = {
  args: { discordInviteUrl: null },
  parameters: { docs: { description: { story: "With no Discord invite configured, the row is left out." } } },
  play: async ({ canvasElement }) => {
    const menu = await open(canvasElement, "Rick Doe");
    await expect(await menu.findByRole("menuitem", { name: "Settings" })).toBeVisible();
    await expect(menu.queryByRole("menuitem", { name: "Discord community" })).toBeNull();
  },
};

export const LongName: Story = {
  args: {
    name: "Alexandra Maria Konstantinopoulou",
    email: "alexandra.konstantinopoulou@example.com",
  },
  parameters: { docs: { description: { story: "A long name and email are cut short within the menu's width." } } },
  play: async ({ canvasElement }) => {
    const menu = await open(canvasElement, "Alexandra Maria Konstantinopoulou");
    const email = await menu.findByText("alexandra.konstantinopoulou@example.com");
    await expect(email.scrollWidth).toBeGreaterThan(email.clientWidth);
  },
};
