import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, fn, userEvent, within } from "storybook/test";
import { StandPopupCard } from "~/features/airport/components/Briefing/StandPopupCard";
import { ClosureFacility } from "~/features/airport/model/closure.model";
import {
  BridgeAvailability,
  DeicingCapability,
  FuelingOption,
  GroundUnitAvailability,
  NoiseSensitivity,
  ParkingAssistance,
  StairsBoarding,
} from "~/features/parking-position";
import { frankfurtLayoutStands, frankfurtLayoutTerminals } from "../../fixtures/airportBriefing";
import { closure } from "../../fixtures/closures";

const stand = frankfurtLayoutStands.find(({ name }) => name === "A11") ?? frankfurtLayoutStands[0];
const terminal = frankfurtLayoutTerminals.find(({ id }) => id === stand.terminalId) ?? null;

const meta = {
  title: "Library/Airport briefing/Stand popup",
  component: StandPopupCard,
  decorators: [
    (Story) => (
      <div className="w-fit rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-700 dark:bg-gray-900">
        <Story />
      </div>
    ),
  ],
  args: {
    parkingPosition: {
      ...stand,
      maxWingspan: 65,
      bridge: BridgeAvailability.Yes,
      gpu: GroundUnitAvailability.Bridge,
      fuelingOptions: FuelingOption.Hydrant,
      assistance: ParkingAssistance.Vdgs,
      noiseSensitivity: NoiseSensitivity.Yes,
      noiseSensitivityStartTime: "22:00",
      noiseSensitivityEndTime: "05:00",
      noiseSensitivityText: "Engine runs need Operations' approval.",
    },
    terminal,
    closures: [],
    onClose: fn(),
  },
  parameters: {
    docs: {
      description: {
        component: `
What a stand clicked on the airport map tells, kept small enough to sit over the map: its name, terminal and whether
it sits at a gate or remote on one line; the largest wingspan it takes when recorded, how it is entered and what it
is used for on the next; then only the services it has (bridge, stairs, ground power, preconditioned air, fuel,
de-icing, guidance), each with its detail on hover, or "No services recorded"; and its noise restrictions when it has
any. On the pilot's departure or arrival airport, the actions below set it as the flight's stand; anywhere else the
popup only describes it. The close button and Escape close it.
`,
      },
    },
  },
} satisfies Meta<typeof StandPopupCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Facts: Story = {
  play: async ({ canvasElement, args }) => {
    const card = within(canvasElement).getByRole("region", { name: "Stand A11" });
    await expect(card).toHaveFocus();
    await expect(card).toHaveTextContent("65 m max span");
    await expect(within(card).getByRole("list", { name: "Services" })).toHaveTextContent(
      /^BridgeStairsGPUHydrant fuelVDGS$/,
    );
    await expect(card).toHaveTextContent("Noise sensitive, 22:00–05:00 UTC");
    await userEvent.keyboard("{Escape}");
    await expect(args.onClose).toHaveBeenCalledTimes(1);
    await userEvent.click(within(card).getByRole("button", { name: "Close stand details" }));
    await expect(args.onClose).toHaveBeenCalledTimes(2);
  },
};

export const Closed: Story = {
  args: { closures: [closure("A11", "NOTAM A2841/26", { facility: ClosureFacility.Stand })] },
  play: async ({ canvasElement }) => {
    await expect(within(canvasElement).getByRole("region")).toHaveTextContent("ClosedNOTAM A2841/26");
  },
};

export const WithActions: Story = {
  args: {
    parkingPosition: {
      ...stand,
      bridge: BridgeAvailability.No,
      stairs: StairsBoarding.No,
      gpu: GroundUnitAvailability.No,
      pca: GroundUnitAvailability.No,
      fuelingOptions: FuelingOption.None,
      deicing: DeicingCapability.No,
      assistance: ParkingAssistance.None,
    },
    actions: (
      <button type="button" className="text-sm underline">
        Set as departure stand
      </button>
    ),
  },
  parameters: {
    docs: {
      description: {
        story: "On the flight's departure airport, with a stand whose wingspan and services nobody recorded.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const card = within(canvasElement).getByRole("region", { name: "Stand A11" });
    await expect(card).not.toHaveTextContent("max span");
    await expect(card).toHaveTextContent("No services recorded");
    await expect(within(card).getByRole("button", { name: "Set as departure stand" })).toBeVisible();
  },
};
