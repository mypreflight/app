import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent } from "storybook/test";
import { CabinLayoutTable } from "~/features/cabin-layout/components/Table/CabinLayoutTable";
import {
  aa77w,
  aa77wVariant2,
  aa321,
  aa772,
  airbusA321,
  americanAirlines,
  boeing777200er,
  boeing777300er,
  cx77w,
  kl77w,
} from "../../fixtures/fleet";
import { expectEmptyRow } from "../../support/emptyRow";
import { atWidth, expectPhonePageFits, onPhonePage } from "../../support/frames";

const meta = {
  title: "Operations/Cabin layouts/Layout table",
  component: CabinLayoutTable,
  decorators: [atWidth(1124)],
  args: {
    layouts: [aa321, aa772, aa77w, aa77wVariant2, cx77w, kl77w],
    operators: [americanAirlines],
    airframes: [boeing777300er, boeing777200er, airbusA321],
  },
  argTypes: { layouts: { control: false }, operators: { control: false }, airframes: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "The cabin layout catalogue: whose cabin and which aircraft type each layout draws, what it was read from, and whether LOPA still publishes it. An airline or a type MyPreflight doesn't hold shows its code alone.",
      },
    },
  },
} satisfies Meta<typeof CabinLayoutTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Catalogue: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("6 layouts")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "aa-77w" })).toHaveAttribute("href", "/cabin-layouts/aa-77w");
    await expect(canvas.getByText("Variant 2")).toBeVisible();
    await expect(canvas.getAllByText("Boeing 777-300ER")).toHaveLength(4);
  },
};

export const FilteredByAirline: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Airline/ }));
    await userEvent.type(await screen.findByPlaceholderText("Name or IATA code"), "american");
    await userEvent.click(await screen.findByRole("checkbox", { name: /American Airlines/ }));
    await expect(await canvas.findByText("4 of 6 layouts")).toBeVisible();
  },
};

export const Withdrawn: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Status/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: "Withdrawn" }));
    await expect(await canvas.findByText("1 of 6 layouts")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "aa-772" })).toBeVisible();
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
