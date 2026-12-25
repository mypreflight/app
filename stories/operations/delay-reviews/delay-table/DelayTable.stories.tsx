import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, screen, userEvent } from "storybook/test";
import { DelayTable } from "~/features/delay/components/Table/DelayTable";
import { ReviewedClockIllustration } from "~/features/delay/components/Table/ReviewedClockIllustration";
import { airportMarker, outlinesOf } from "../../../fixtures/airports";
import { acceptedDelay, allocatedDelay, partlyAllocatedDelay } from "../../../fixtures/delays";
import { fleetAirports } from "../../../fixtures/fleet";
import { withApi } from "../../../support/api";
import { expectEmptyRow } from "../../../support/emptyRow";
import { atWidth, expectPhonePageFits, onPhonePage } from "../../../support/frames";
import { onPage } from "../../../support/navigation";

const airportService = {
  fetchMarkers: async () => fleetAirports.map(airportMarker),
  fetchOutline: outlinesOf(fleetAirports),
};

const meta = {
  title: "Operations/Delay reviews/Delay table/Table",
  component: DelayTable,
  decorators: [withApi({ airportService }), atWidth(1124)],
  args: {
    reviews: [partlyAllocatedDelay, allocatedDelay],
    emptyRow: {
      illustration: <ReviewedClockIllustration />,
      title: "Nothing to review",
      text: "A late flight waits here until every late minute has a reason you accepted.",
    },
  },
  argTypes: { reviews: { control: false }, emptyRow: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          "The delays on the Delay reviews page, latest scheduled off-block first: the flight and its captain, how many minutes still have no reason, and the reports waiting for a decision. A row opens the flight's delays, where Operations decide.",
      },
    },
  },
} satisfies Meta<typeof DelayTable>;

export default meta;

type Story = StoryObj<typeof meta>;

export const ToReview: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByText("2 delays")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "AA4911" })).toHaveAttribute("href", "/flights/one/delays");
    await expect(canvas.getByText("8 min unallocated")).toBeVisible();
    await expect(canvas.getByText("2 to decide")).toBeVisible();
  },
};

export const FilteredByReason: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Reports/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: /Tug broken/ }));
    await expect(await canvas.findByText("1 of 2 delays")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "AA4913" })).toBeVisible();
  },
};

export const FilteredByCaptain: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(canvas.getByRole("button", { name: /^Captain/ }));
    await userEvent.click(await screen.findByRole("checkbox", { name: /Alan Doe/ }));
    await expect(await canvas.findByText("1 of 2 delays")).toBeVisible();
    await expect(canvas.getByRole("link", { name: "AA4911" })).toBeVisible();
  },
};

export const Reviewed: Story = {
  args: { reviews: [acceptedDelay] },
  decorators: [onPage("/delays?status=settled")],
  play: async ({ canvas }) => {
    await expect(canvas.getByText("1 delay")).toBeVisible();
    await expect(canvas.getByText("2 accepted")).toBeVisible();
  },
};

export const NothingToReview: Story = {
  args: { reviews: [] },
  play: async ({ canvasElement }) => {
    await expectEmptyRow(canvasElement, "Nothing to review");
  },
};

export const Phone: Story = {
  decorators: [onPhonePage(366)],
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText("2 to decide")).toBeVisible();
    await expectPhonePageFits(canvasElement);
  },
};
