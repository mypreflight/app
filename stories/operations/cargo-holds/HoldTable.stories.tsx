import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent } from "storybook/test";
import { HoldTable } from "~/features/cargo-hold/components/Table/HoldTable";
import { a321HoldVariants, airbusA321, b77wHoldVariants, boeing777300er } from "../../fixtures/fleet";
import { expectEmptyRow } from "../../support/emptyRow";
import { atWidth, expectPhonePageFits, onPhonePage } from "../../support/frames";

const meta = {
  title: "Operations/Cargo holds/Hold table",
  component: HoldTable,
  decorators: [atWidth(1124)],
  args: {
    layouts: [
      { type: "B77W", variants: b77wHoldVariants },
      { type: "A321", variants: a321HoldVariants },
    ],
    airframes: [boeing777300er, airbusA321],
  },
  argTypes: { layouts: { control: false }, airframes: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "The cargo hold catalogue: each aircraft type with its hold variants, and the decks, positions and volume of the variant used by default. A hold without positions is loaded loose.",
      },
    },
  },
} satisfies Meta<typeof HoldTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Catalogue: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2 types")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "B77W" })).toHaveAttribute("href", "/cargo-holds/B77W");
    await expect(canvas.getByText("201.6 m³")).toBeVisible();
  },
};

export const FoundByName: Story = {
  play: async ({ canvas }) => {
    await userEvent.type(canvas.getByPlaceholderText("ICAO type or name"), "airbus");
    await expect(await canvas.findByText("1 of 2 types")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "A321" })).toBeVisible();
  },
};

export const NoMainDeck: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Decks/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: "Main deck" }));
    await expect(await canvas.findByText("0 of 2 types")).toBeVisible();
  },
};

export const EmptyCatalogue: Story = {
  args: { layouts: [] },
  play: async ({ canvasElement }) => {
    await expectEmptyRow(canvasElement, "The catalogue is empty");
  },
};

export const Phone: Story = {
  decorators: [onPhonePage(366)],
  play: async ({ canvasElement }) => {
    await expectPhonePageFits(canvasElement);
  },
};
