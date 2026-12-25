import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, waitFor, within } from "storybook/test";
import { AirportOutlineAvatar } from "~/features/airport/components/Airport/AirportOutlineAvatar";
import { AirportShapeFrame } from "~/features/airport/components/Airport/AirportShapeFrame";
import { outlinesOf } from "../fixtures/airports";
import { kennedy } from "../fixtures/airportsLibrary";
import { withApi } from "../support/api";

const outlineOf = fn(outlinesOf([kennedy]));
const outlineFarBelow = fn(outlinesOf([kennedy]));

const meta = {
  title: "Shared/Airport outline",
  component: AirportOutlineAvatar,
  decorators: [withApi({ airportService: { fetchOutline: outlineOf } })],
  args: { airportId: kennedy.id },
  argTypes: {
    airportId: { description: "The airport to draw." },
    fallback: {
      control: false,
      description: "What stands in for an airport without an outline; an empty plate if left out.",
    },
  },
  parameters: {
    docs: {
      description: {
        component: `
The small drawing of an airport in the airport pickers, Operations' airport list, the pinned airport drawer, a
rotation's route and the first visits. The lists hold no outlines, so each one is read by itself once its place has
settled on screen, and kept for the visit. The plate is empty until then.
`,
      },
    },
  },
} satisfies Meta<typeof AirportOutlineAvatar>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Outline: Story = {
  parameters: { docs: { description: { story: "New York JFK, once its outline has been read." } } },
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(canvasElement.querySelector("svg path")).toBeInTheDocument());
    await expect(outlineOf).toHaveBeenCalledWith(kennedy.id);
  },
};

export const NoOutline: Story = {
  args: { fallback: <AirportShapeFrame shape={null} /> },
  decorators: [withApi({ airportService: { fetchOutline: async () => null } })],
  parameters: {
    docs: {
      description: { story: "Operations' list marks an airport that has no outline, or whose outline can't be read." },
    },
  },
  play: async ({ canvasElement }) => {
    await expect(await within(canvasElement).findByText("No outline")).toBeInTheDocument();
  },
};

export const OffScreen: Story = {
  decorators: [
    (Story) => (
      <div className="h-20 overflow-y-auto">
        <div className="h-[200vh]" />
        <Story />
      </div>
    ),
    withApi({ airportService: { fetchOutline: outlineFarBelow } }),
  ],
  parameters: {
    docs: { description: { story: "An airport further down a list is read only once the list is scrolled to it." } },
  },
  play: async ({ canvasElement }) => {
    await new Promise((resolve) => setTimeout(resolve, 500));
    await expect(outlineFarBelow).not.toHaveBeenCalled();
    canvasElement.querySelector(".overflow-y-auto")?.scrollTo({ top: 100_000 });
    await waitFor(() => expect(outlineFarBelow).toHaveBeenCalledWith(kennedy.id));
  },
};
