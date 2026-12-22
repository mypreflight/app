import type { Meta, StoryObj } from "@storybook/react-vite";
import { expect, fn, userEvent, within } from "storybook/test";
import { FlightBottomBar } from "~/features/flight/components/Briefing/FlightBottomBar";

const meta = {
  title: "Current flight/Records/Bottom bar",
  component: FlightBottomBar,
  args: {
    canDeclareEmergency: true,
    canReportDiversion: true,
    onDeclareEmergency: fn(),
    onReportDiversion: fn(),
  },
  parameters: {
    docs: {
      description: {
        component: `
What the flight page puts in the shell's bottom bar from \`md\` up: Declare emergency over Report diversion in one
narrow column. The shell sets it at the end of the pilot's pinned airports (\`PinnedAirportsDrawer\`), and hides it
while an airport's briefing is open.
`,
      },
    },
  },
} satisfies Meta<typeof FlightBottomBar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const InFlight: Story = {
  parameters: {
    docs: { description: { story: "In cruise: both actions are open, one over the other." } },
  },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement);
    const declare = canvas.getByRole("button", { name: "Declare emergency" }).getBoundingClientRect();
    const report = canvas.getByRole("button", { name: "Report diversion" }).getBoundingClientRect();
    await expect(Math.round(declare.left)).toBe(Math.round(report.left));
    await expect(report.top).toBeGreaterThan(declare.bottom - 1);
    await userEvent.click(canvas.getByRole("button", { name: "Report diversion" }));
    await expect(args.onReportDiversion).toHaveBeenCalled();
  },
};

export const BeforeOffBlock: Story = {
  args: { canDeclareEmergency: false, canReportDiversion: false },
  parameters: { docs: { description: { story: "Checked in: both actions wait for off-block." } } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    await expect(canvas.getByRole("button", { name: "Declare emergency" })).toBeDisabled();
    await expect(canvas.getByRole("button", { name: "Report diversion" })).toBeDisabled();
  },
};
