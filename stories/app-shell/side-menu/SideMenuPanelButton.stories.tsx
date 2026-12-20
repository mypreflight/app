import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { SIDE_MENU_PANEL_ID, SideMenuPanelButton } from "~/shared/ui/SideMenu/SideMenuPanelButton";

const meta = {
  title: "App shell/Side menu/Panel button",
  component: SideMenuPanelButton,
  args: {
    shown: true,
    onClick: fn(),
  },
  parameters: {
    docs: {
      description: {
        component:
          "Hides or shows the side menu's panel. The panel's header holds it while the panel is shown, and the top bar starts with it while the panel is hidden, so the way back sits where the panel was. It names the panel as the element it controls and says whether the panel is shown, and once it has hidden or shown the panel it moves focus to the other button, which is now the one on screen.",
      },
    },
  },
} satisfies Meta<typeof SideMenuPanelButton>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InThePanel: Story = {
  parameters: { docs: { description: { story: "In the panel's header, while the panel is shown." } } },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole("button", { name: "Hide the menu" });

    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(button).toHaveAttribute("aria-controls", SIDE_MENU_PANEL_ID);
    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalled();
  },
};

export const InTheTopBar: Story = {
  args: { shown: false },
  parameters: { docs: { description: { story: "At the start of the top bar, while the panel is hidden." } } },
  play: async ({ canvasElement, args }) => {
    const button = within(canvasElement).getByRole("button", { name: "Show the menu" });

    await expect(button).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(button);
    await expect(args.onClick).toHaveBeenCalled();
  },
};
