import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AirportNotamsBrief } from "~/features/airport/components/Briefing/AirportNotamsBrief";
import { frankfurtNotams } from "../../fixtures/airportBriefing";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Library/Airport briefing/NOTAMs",
  component: AirportNotamsBrief,
  decorators: [atWidth(440)],
  args: { icaoCode: "EDDF", notams: { status: "ready", notams: frankfurtNotams } },
  parameters: {
    docs: {
      description: {
        component:
          "The NOTAMs in force at the airport, with their count. The API stores them when a flight plan through the airport is imported, which the header says, so an airport no imported plan used has none.",
      },
    },
  },
} satisfies Meta<typeof AirportNotamsBrief>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InForce: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("A2841/26")).toBeVisible();
    await expect(canvas.getByRole("region", { name: "NOTAMs" })).toHaveTextContent("NOTAMs1");
  },
};

export const NoneInForce: Story = {
  args: { notams: { status: "ready", notams: [] } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("No NOTAMs in force at EDDF.")).toBeVisible();
  },
};

export const Unavailable: Story = {
  args: { notams: { status: "ready", notams: null } },
};

export const Loading: Story = {
  args: { notams: { status: "loading" } },
};
