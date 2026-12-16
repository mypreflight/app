import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { CurrentLocationHero } from "~/features/flight/components/Dashboard/Main/Hero/CurrentLocationHero";
import { groundStopAfterFlight, newYorkLayout, travelAfterFlight } from "../../fixtures/groundStops";

const meta = {
  title: "Home/Current location/Hero",
  component: CurrentLocationHero,
  decorators: [
    (Story) => (
      <div className="@container" style={{ width: 1136, maxWidth: "100%" }}>
        <Story />
      </div>
    ),
  ],
  args: {
    groundStop: groundStopAfterFlight(),
    layout: newYorkLayout,
    latestTravel: travelAfterFlight(),
    travelFlightNumber: "DLH400",
    onTravelCreated: () => undefined,
  },
} satisfies Meta<typeof CurrentLocationHero>;

export default meta;

type Story = StoryObj<typeof meta>;

export const AfterAFlight: Story = {};
