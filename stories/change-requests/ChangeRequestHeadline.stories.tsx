import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { ChangeRequestHeadline } from "~/features/change-request/components/Review/ChangeRequestHeadline";
import { UserRole } from "~/features/user/model/user.model";
import { crewProposal, gsxProposal } from "../fixtures/changeRequests";
import { signedInAs } from "../support/auth";
import { atWidth, CARD_WIDTHS } from "../support/frames";

const meta = {
  title: "Change requests/Headline",
  component: ChangeRequestHeadline,
  decorators: [signedInAs(UserRole.Operations)],
  args: {
    detail: crewProposal,
    airport: null,
    canOpenAirports: true,
  },
} satisfies Meta<typeof ChangeRequestHeadline>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FromCrew: Story = {
  parameters: {
    docs: { description: { story: "A proposal a cabin crew member sent from the stand's page." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText("445")).toBeVisible();
    await expect(canvas.getByText(/^Proposed by/)).toBeVisible();
    await expect(canvas.getByText("Rick Doe")).toBeVisible();
  },
};

export const FromGsx: Story = {
  parameters: {
    docs: {
      description: {
        story:
          "A proposal GSX reported through a pilot's Transponder. It has no requester, so nobody can withdraw it and the reviewer's reason goes on record only.",
      },
    },
  },
  args: { detail: gsxProposal },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getByText(/^Reported by/)).toBeVisible();
    await expect(canvas.getByText("GSX")).toBeVisible();
    await expect(canvas.queryByText(/^Proposed by/)).toBeNull();
  },
};

export const OnAPhone: Story = {
  decorators: [atWidth(CARD_WIDTHS.phone)],
  parameters: {
    docs: { description: { story: "The GSX proposal on a phone: the line wraps under the stand." } },
  },
  args: { detail: gsxProposal },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.scrollWidth).toBeLessThanOrEqual(canvasElement.clientWidth);
  },
};
