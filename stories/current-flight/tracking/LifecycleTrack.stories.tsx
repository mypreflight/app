import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect } from "storybook/test";
import { FlightServiceType, FlightStatus } from "~/features/flight";
import {
  LifecycleTrack,
  type LifecycleTrackLabels,
  type LifecycleTrackTone,
} from "~/features/flight/components/Dashboard/Tracking/Progress/LifecycleTrack";
import { lifecycleSteps } from "~/features/flight/model/calculation/lifecycle.calculation";
import { type FlightFixtureOptions, flightFixture } from "../../fixtures/flights";
import { onCard } from "../../support/frames";

type LifecycleArgs = FlightFixtureOptions & {
  tone: LifecycleTrackTone;
  labels: LifecycleTrackLabels;
};

const meta = {
  title: "Current flight/Tracking/Lifecycle track",
  render: ({ tone, labels, ...fixture }) => {
    const flight = flightFixture(fixture);

    return (
      <div className="@container">
        <LifecycleTrack
          steps={lifecycleSteps(flight.status, flight.timesheet, [])}
          serviceType={flight.serviceType}
          tone={tone}
          labels={labels}
        />
      </div>
    );
  },
  decorators: [onCard],
  args: {
    route: "short",
    status: FlightStatus.InCruise,
    serviceType: FlightServiceType.Passenger,
    tone: "plain",
    labels: "wide",
  },
  argTypes: {
    route: { control: "inline-radio", options: ["short", "longHaul"] },
    status: { control: "select", options: Object.values(FlightStatus) },
    serviceType: { control: "inline-radio", options: Object.values(FlightServiceType) },
    tone: {
      description:
        "Plain on cards; sky on the dashboard's sky band, where muted text and empty segments take the band's indigo.",
      control: "inline-radio",
      options: ["plain", "sky"],
    },
    labels: {
      description: "The container width from which the stage names and times show: 42rem (wide) or 28rem (medium).",
      control: "inline-radio",
      options: ["wide", "medium"],
    },
  },
  parameters: {
    docs: {
      description: {
        component: `
The flight's six stages as one segmented bar: check-in, boarding, taxi out, cruise, taxi in and offboarding.

- **Stages** start when the crew checks in, starts boarding, or reports off-block, takeoff, arrival or on-block.
  Offboarding runs from on-block until the flight is closed, and a closed flight shows every stage done.

- **Done** stages are gray-400, **upcoming** gray-200, and the **current** stage is Signal Indigo Mark. When the
  current stage has a known span, its segment fills with progress through it.
- **Widths** are fixed: cruise, the longest part of every flight, is four times as wide as each other stage, so the
  track keeps its shape as the flight moves through it.
- **Labels and times** appear when the track's container is at least 42rem wide: the stage name in micro-caps, and its
  actual time, or its estimated or scheduled time with a certainty mark. Below that width they stay for screen readers
  only. With \`labels="medium"\` they appear from 28rem, with the stage names in sentence case and wider gaps, so
  neighbouring names stay apart when every stage is at its narrowest; below 28rem one line under the bar names the
  current stage and the next one, each with its time.
- **Sky tone** is for the dashboard's sky band: muted text, done and upcoming segments take the band's indigo instead of
  gray, so they keep their contrast on every sky.

Cargo flights name the handling stages Loading and Unloading.
`,
      },
    },
  },
} satisfies Meta<LifecycleArgs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Labelled: Story = {
  parameters: {
    docs: { description: { story: "As on the tracking page: stage names and times under each segment." } },
  },
};

export const OnTheSkyBand: Story = {
  args: { tone: "sky", labels: "medium" },
  decorators: [
    (Story) => (
      <div data-sky="day" className="sky-band rounded-2xl p-6">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story:
          "As on the dashboard's Current flight hero: the sky tone, with the stages named in sentence case from 28rem.",
      },
    },
  },
};

export const OnTheSkyBandNarrow: Story = {
  args: { tone: "sky", labels: "medium" },
  decorators: [
    (Story) => (
      <div data-sky="day" className="sky-band w-80 rounded-2xl p-6">
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      description: {
        story: "The hero on a phone: too narrow to name every stage, so one line names the current and the next.",
      },
    },
  },
  play: async ({ canvas }) => {
    await expect(canvas.getByText("Cruise", { selector: "p span" })).toBeVisible();
    await expect(canvas.getByText("Next: Taxi in")).toBeVisible();
  },
};

export const BeforeDeparture: Story = {
  args: { status: FlightStatus.CheckedIn },
  parameters: { docs: { description: { story: "Crew checked in; everything after check-in is upcoming." } } },
};

export const CargoUnloading: Story = {
  args: { route: "longHaul", status: FlightStatus.OffboardingStarted, serviceType: FlightServiceType.Cargo },
  parameters: { docs: { description: { story: "A cargo flight unloading, with the cargo stage names." } } },
};
