import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect } from "storybook/test";
import { RepositionEndCell } from "~/features/aircraft/components/Table/RepositionEndCell";
import { repositions } from "../../../../fixtures/movements";
import { atWidth } from "../../../../support/frames";

const { departureAirport } = repositions[0];

const meta = {
  title: "Operations/Operators/Aircraft/Movement table/Reposition airport",
  component: RepositionEndCell,
  decorators: [atWidth(130)],
  args: { airport: departureAirport },
  argTypes: { airport: { control: false } },
  parameters: {
    docs: {
      description: {
        component: "The airport a reposition left or reached. It has no times, because none are recorded.",
      },
    },
  },
} satisfies Meta<typeof RepositionEndCell>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Airport: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole("link", { name: departureAirport.iataCode })).toHaveAttribute(
      "href",
      `/airports/${departureAirport.id}`,
    );
  },
};
