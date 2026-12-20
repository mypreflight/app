import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, within } from "storybook/test";
import { PilotRotationCancellation } from "~/features/rotation/components/PilotRotationCancellation";
import { canceledRotation } from "../fixtures/rotations";
import { atWidth } from "../support/frames";

const meta = {
  title: "Rotations/Cancellation",
  component: PilotRotationCancellation,
  decorators: [atWidth(544)],
  args: { rotation: canceledRotation },
  argTypes: { rotation: { control: false } },
  parameters: {
    docs: {
      description: {
        component: `
Why a rotation was cancelled, under its legs on the pilot's rotation page: a tinted card with Operations' reason, then
who cancelled it and when, in UTC. Operations' own rotation page keeps \`RotationCancellationNotice\`.`,
      },
    },
  },
} satisfies Meta<typeof PilotRotationCancellation>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithReason: Story = {
  parameters: {
    docs: { description: { story: "Operations cancelled the rotation after its first leg and said why." } },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("heading", { name: "Cancellation" })).toBeVisible();
    await expect(canvas.getByText("The aircraft went into heavy maintenance after the first leg.")).toBeVisible();
    await expect(canvas.getByText(/^Cancelled by/)).toHaveTextContent("Cancelled by Alice Doe · 24NOV 08:15z");
  },
};
