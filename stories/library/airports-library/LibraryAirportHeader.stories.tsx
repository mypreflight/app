import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { LibraryAirportHeader } from "~/features/airport/components/Library/LibraryAirportHeader";
import { warsawAirport } from "../../fixtures/warsawAirportMap";
import { atWidth } from "../../support/frames";
import { withPinnedAirports } from "../../support/pins";

const meta = {
  title: "Library/Airports library/Airport header",
  component: LibraryAirportHeader,
  decorators: [withPinnedAirports, atWidth(504)],
  args: { airport: warsawAirport },
  argTypes: { airport: { description: "The airport the page is about." } },
  parameters: {
    docs: {
      description: {
        component: `
The top of the panel on an airport's page: its outline, name and data quality, where it is, its codes and the local
time, with the button that pins it.
`,
      },
    },
  },
} satisfies Meta<typeof LibraryAirportHeader>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Airport: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { level: 1 })).toHaveTextContent("Warsaw Chopin");
    const time = canvas.getByText(/Local time/);
    await expect(time.scrollWidth).toBeLessThanOrEqual(time.clientWidth);
  },
};
