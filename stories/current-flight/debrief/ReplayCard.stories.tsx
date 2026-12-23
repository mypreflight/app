import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fireEvent, userEvent, within } from "storybook/test";
import { ReplayCard } from "~/features/debrief/components/Replay/ReplayCard";
import { useReplay } from "~/features/debrief/hooks/useReplay";
import type { LandingDebrief, TakeoffDebrief } from "~/features/debrief/model/debrief.model";
import { debriefedFlight, landingDebrief, takeoffDebrief } from "../../fixtures/debrief";

type Props = {
  part: TakeoffDebrief | LandingDebrief;
  timezone: string;
};

function Replay({ part, timezone }: Props) {
  const { closeUp, key } = part;
  const replay = useReplay({ from: closeUp[0].at, to: closeUp[closeUp.length - 1].at, start: key.at });

  return <ReplayCard flight={debriefedFlight()} timezone={timezone} part={part} replay={replay} />;
}

const meta = {
  title: "Current flight/Debrief/Replay",
  component: Replay,
  args: { part: landingDebrief, timezone: "America/New_York" },
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component:
          "The recorded seconds around touchdown or lift-off, replayed in 3D at the speed they were flown. The aircraft takes its shape from its type and its fin from the airline, the runway its size and markings from the airport, and the sky the time of day there. Drag to look around, or pick a camera. Where the browser can't draw 3D, a line says so and the readings still work.",
      },
    },
  },
} satisfies Meta<typeof Replay>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Landing: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const slider = canvas.getByRole("slider", { name: "Seconds from touchdown" });
    await expect(slider).toHaveAttribute("aria-valuetext", "0.0 s");

    fireEvent.change(slider, { target: { value: landingDebrief.key.at - 5000 } });
    await expect(slider).toHaveAttribute("aria-valuetext", "−5.0 s");

    await userEvent.click(canvas.getByRole("button", { name: "Side" }));
    await expect(canvas.getByRole("button", { name: "Side" })).toHaveAttribute("aria-pressed", "true");

    await userEvent.click(canvas.getByRole("button", { name: "Play" }));
    await userEvent.click(await canvas.findByRole("button", { name: "Pause" }));
    await expect(canvas.getByRole("button", { name: "Play" })).toBeVisible();
  },
};

export const Takeoff: Story = {
  args: { part: takeoffDebrief, timezone: "Europe/Berlin" },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByText("Climb rate")).toBeVisible();
  },
};
