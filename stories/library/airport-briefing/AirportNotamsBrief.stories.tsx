import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { AirportNotamsBrief } from "~/features/airport/components/Briefing/AirportNotamsBrief";
import { frankfurtNotams } from "../../fixtures/airportBriefing";
import { notamClosures } from "../../fixtures/closures";
import { atWidth } from "../../support/frames";

const meta = {
  title: "Library/Airport briefing/NOTAMs",
  component: AirportNotamsBrief,
  decorators: [atWidth(440)],
  args: {
    icaoCode: "EDDF",
    notams: { status: "ready", notams: frankfurtNotams },
    closures: { status: "ready", value: notamClosures(null) },
  },
  parameters: {
    docs: {
      description: {
        component:
          "The NOTAMs in force at the airport, with their count. The header says how fresh they are: when they were last checked with the FAA or, at an airport not followed there, that they are updated when a flight plan is imported. An empty list at an airport not checked with the FAA, such as a small one no flight uses, is called unknown, never clear.",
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

export const FromTheFaa: Story = {
  args: { closures: { status: "ready", value: notamClosures("2026-07-08T11:52:00.000Z") } },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("region", { name: "NOTAMs" })).toHaveTextContent(
      /FAA, checked .*11:52z/,
    );
  },
};

export const NoneInForce: Story = {
  args: {
    notams: { status: "ready", notams: [] },
    closures: { status: "ready", value: notamClosures("2026-07-08T11:52:00.000Z") },
  },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("No NOTAMs in force at EDDF.")).toBeVisible();
  },
};

export const NotFollowed: Story = {
  args: { icaoCode: "EPZG", notams: { status: "ready", notams: [] } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByText("No NOTAMs on record for EPZG.")).toBeVisible();
    await expect(canvas.queryByText("No NOTAMs in force at EPZG.")).toBeNull();
  },
};

export const Unavailable: Story = {
  args: { notams: { status: "ready", notams: null } },
};

export const Loading: Story = {
  args: { notams: { status: "loading" } },
};
