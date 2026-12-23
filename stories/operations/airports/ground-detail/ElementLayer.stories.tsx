import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { MapContainer } from "react-leaflet";
import { expect } from "storybook/test";
import { GroundLayer } from "~/features/ground-detail/components/GroundLayer";
import { warsawItems } from "../../../fixtures/groundDetail";

const drawable = warsawItems.filter(({ imported }) => imported !== null);

const meta = {
  title: "Operations/Airports/Ground detail/Element layer",
  component: GroundLayer,
  decorators: [
    (Story) => (
      <MapContainer
        center={[52.1702, 20.9485]}
        zoom={16}
        zoomControl={false}
        attributionControl={false}
        className="h-80 w-[40rem] rounded-xl"
      >
        <Story />
      </MapContainer>
    ),
  ],
  args: { items: drawable, tone: "active" },
  parameters: {
    docs: {
      description: {
        component:
          "Draws ground elements on the map in one of four tones: the surroundings, the kind being worked on, the element picked, and where OpenStreetMap has it.",
      },
    },
  },
} satisfies Meta<typeof GroundLayer>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Active: Story = {
  parameters: { docs: { description: { story: "The kind of element being worked on." } } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll(".ground-line--active")).toHaveLength(1);
    await expect(canvasElement.querySelectorAll(".ground-point--active")).toHaveLength(1);
    await expect(canvasElement.querySelectorAll(".ground-area--active")).toHaveLength(1);
  },
};

export const Context: Story = {
  args: { tone: "context" },
  parameters: { docs: { description: { story: "Everything else, faint, to find one's way by." } } },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll(".ground-line--context")).toHaveLength(1);
  },
};
