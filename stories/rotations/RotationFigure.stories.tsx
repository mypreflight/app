import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { RotationFigure, RotationFigureOf } from "~/features/rotation/components/RotationFigure";

const meta = {
  title: "Rotations/Figure",
  component: RotationFigure,
  decorators: [
    (Story) => (
      <dl className="flex flex-wrap">
        <Story />
      </dl>
    ),
  ],
  args: {
    label: "Great-circle distance",
    children: "6,683",
  },
  argTypes: {
    label: { control: false },
    children: { control: false },
  },
  parameters: {
    docs: {
      description: {
        component: `
One of a rotation's figures, on the active rotation card and the rotation page's header: the value in Data type with
its sentence-case label under it. A second, muted part (\`RotationFigureOf\`) sets the value against its whole or unit.
From \`sm\` up the figures sit in a row split by hairlines; below it they stack two by two and long labels wrap.`,
      },
    },
  },
} satisfies Meta<typeof RotationFigure>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithUnit: Story = {
  args: {
    children: (
      <>
        6,683
        <RotationFigureOf>nm</RotationFigureOf>
      </>
    ),
  },
  parameters: { docs: { description: { story: "The great-circle distance of a rotation, with its unit." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("term")).toHaveTextContent("Great-circle distance");
    await expect(canvas.getByRole("definition")).toHaveTextContent("6,683nm");
  },
};

export const AgainstTheWhole: Story = {
  args: {
    label: "Legs flown",
    children: (
      <>
        1<RotationFigureOf>of 2</RotationFigureOf>
      </>
    ),
  },
  parameters: { docs: { description: { story: "Legs flown so far, against the legs in the rotation." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("term")).toHaveTextContent("Legs flown");
    await expect(canvas.getByText("of 2")).toBeVisible();
  },
};
