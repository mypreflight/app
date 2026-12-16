import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent } from "storybook/test";
import { AssignHoldVariantModal } from "~/features/aircraft/components/AircraftDetails/AssignHoldVariantModal";
import { a321HoldVariants, b77wHoldVariants, n117nn, n724an } from "../../../fixtures/fleet";
import { openedDialog } from "../../../support/modal";

const meta = {
  title: "Operations/Operators/Aircraft/Change cargo hold layout",
  component: AssignHoldVariantModal,
  args: {
    aircraft: n724an,
    variants: b77wHoldVariants,
    assign: fn(),
    cancel: fn(),
  },
  argTypes: {
    aircraft: { control: false },
    variants: { control: false },
    assign: { control: false },
    cancel: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component:
          "Opens from Change layout on an aircraft's Hold layout tab, for Operations, when its type has curated hold layouts. It lists every hold layout of the type with its compartments and loading positions, marks the type's default and the one the aircraft is planned against, and changes the layout cargo is planned against on its flights. An aircraft with no layout of its own is planned against the default, which is not marked as assigned.",
      },
    },
  },
} satisfies Meta<typeof AssignHoldVariantModal>;

export default meta;

type Story = StoryObj<typeof meta>;

export const PlannedAgainstTheDefault: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "N724AN has no hold layout of its own, so nothing is chosen and the button waits. Operations pick the 777-300ER's pallet layout, which takes pallets forward.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change cargo hold layout");
    const allContainers = dialog.getByRole("button", { name: /b77w-ld3/ });
    const pallets = dialog.getByRole("button", { name: /b77w-mixed/ });

    await expect(allContainers).toHaveTextContent("5 compartments · 44 positions");
    await expect(allContainers).toHaveTextContent("Default");
    await expect(pallets).toHaveTextContent("5 compartments · 28 positions");
    await expect(dialog.queryByText("Assigned")).toBeNull();
    await expect(dialog.getByRole("button", { name: /^Change layout/ })).toBeDisabled();

    await userEvent.click(pallets);
    await expect(pallets).toHaveAttribute("aria-pressed", "true");
    await userEvent.click(dialog.getByRole("button", { name: /^Change layout/ }));

    await expect(args.assign).toHaveBeenCalledWith("b77w-mixed");
  },
};

export const BackToContainers: Story = {
  args: { aircraft: { ...n724an, holdVariant: "b77w-mixed" } },
  parameters: {
    docs: {
      description: {
        story:
          "N724AN is planned against the pallet layout, which opens chosen and marked Assigned. Operations go back to containers throughout with ⌘↵ (Ctrl↵ off Apple devices).",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change cargo hold layout");
    const pallets = dialog.getByRole("button", { name: /b77w-mixed/ });

    await expect(pallets).toHaveAttribute("aria-pressed", "true");
    await expect(pallets).toHaveTextContent("Assigned");
    await expect(dialog.getByRole("button", { name: /^Change layout/ })).toBeEnabled();

    await userEvent.click(dialog.getByRole("button", { name: /b77w-ld3/ }));
    await userEvent.keyboard("{Meta>}{Enter}{/Meta}");

    await expect(args.assign).toHaveBeenCalledWith("b77w-ld3");
  },
};

export const LooseLoadedNarrowbody: Story = {
  args: { aircraft: n117nn, variants: a321HoldVariants },
  parameters: {
    docs: {
      description: {
        story:
          "An A321's holds are loaded by hand by default; the other layout takes small containers in two compartments.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change cargo hold layout");
    await expect(dialog.getByText("Choose the hold layout for N117NN aircraft below.")).toBeInTheDocument();
    await expect(dialog.getByRole("button", { name: /a321-bulk/ })).toHaveTextContent(
      "4 compartments · loosely loaded throughout",
    );
    await expect(dialog.getByRole("button", { name: /a321-cls/ })).toHaveTextContent("4 compartments · 10 positions");

    await userEvent.click(dialog.getByRole("button", { name: /a321-cls/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Change layout/ }));

    await expect(args.assign).toHaveBeenCalledWith("a321-cls");
  },
};

export const KeepingTheLayout: Story = {
  parameters: {
    docs: {
      description: {
        story: "Operations changed their mind: Cancel and Escape both close it without changing anything.",
      },
    },
  },
  play: async ({ canvasElement, args }) => {
    const dialog = await openedDialog(canvasElement, "Change cargo hold layout");
    await userEvent.click(dialog.getByRole("button", { name: /b77w-mixed/ }));
    await userEvent.click(dialog.getByRole("button", { name: /^Cancel/ }));
    await userEvent.keyboard("{Escape}");

    await expect(args.cancel).toHaveBeenCalledTimes(2);
    await expect(args.assign).not.toHaveBeenCalled();
  },
};
