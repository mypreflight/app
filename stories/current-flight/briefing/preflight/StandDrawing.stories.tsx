import type { Meta, StoryObj } from "@storybook/react-vite";
import React from "react";
import { expect, within } from "storybook/test";
import { StandIllustration } from "~/features/parking-position/components/StandIllustration";
import type { SceneStand } from "~/features/parking-position/model/calculation/standScene.calculation";
import {
  BridgeAvailability,
  FuelingOption,
  GateLocation,
  ParkingAssistance,
  ParkingPositionType,
  StairsBoarding,
} from "~/features/parking-position/model/parkingPosition.model";
import { StandAircraft } from "~/features/parking-position/model/standAircraft.model";

const AIRCRAFT: [StandAircraft, string, string][] = [
  [StandAircraft.Turboprop, "Turboprop", "AT4x, AT7x, DH8x, DHC6, DHC7, SF34, SB20, E110"],
  [StandAircraft.RegionalRearEngine, "Regional jet, rear engines", "CRJx, E135, E145, F70, F100"],
  [StandAircraft.RegionalWingEngine, "Regional jet, wing engines", "E170 to E195, E75L, E75S, E290, E295"],
  [StandAircraft.SingleAisle, "Single-aisle twin", "Light and medium, and the 757"],
  [StandAircraft.WideBody, "Wide-body twin", "Heavy and super"],
  [StandAircraft.Boeing747, "Boeing 747", "B74x"],
  [StandAircraft.AirbusA340, "Airbus A340", "A34x"],
  [StandAircraft.AirbusA380, "Airbus A380", "A38x"],
];

const GATE: SceneStand = {
  location: GateLocation.Gate,
  bridge: BridgeAvailability.Yes,
  stairs: StairsBoarding.No,
  type: ParkingPositionType.StraightIn,
  assistance: ParkingAssistance.Vdgs,
  fuelingOptions: FuelingOption.Hydrant,
};

const REMOTE: SceneStand = {
  location: GateLocation.Remote,
  bridge: BridgeAvailability.No,
  stairs: StairsBoarding.WithBusTransport,
  type: ParkingPositionType.StraightIn,
  assistance: ParkingAssistance.Marshaller,
  fuelingOptions: FuelingOption.Truck,
};

const SETUPS: [string, SceneStand][] = [
  ["Gate, bridge", GATE],
  ["Gate, bridge, angled", { ...GATE, type: ParkingPositionType.Angled }],
  ["Gate, taxi-through", { ...GATE, type: ParkingPositionType.StraightInTaxiThrough }],
  ["Gate, bridge and rear stairs", { ...GATE, stairs: StairsBoarding.WithPassengerWalking }],
  ["Remote, stairs and bus", REMOTE],
  [
    "Remote, stairs and walk, angled",
    { ...REMOTE, stairs: StairsBoarding.WithPassengerWalking, type: ParkingPositionType.Angled },
  ],
];

const BOARDING: [string, SceneStand][] = [
  ["Air bridge", GATE],
  ["Air bridge and stairs with walk", { ...GATE, stairs: StairsBoarding.WithPassengerWalking }],
  ["Stairs with walk", { ...GATE, bridge: BridgeAvailability.No, stairs: StairsBoarding.WithPassengerWalking }],
  ["Stairs with bus", { ...REMOTE }],
  ["Stairs with bus or walk", { ...REMOTE, stairs: StairsBoarding.WithBusOrPassengerWalking }],
  ["No boarding listed", { ...REMOTE, stairs: StairsBoarding.No }],
];

const STAND_TYPES: [string, ParkingPositionType][] = [
  ["Straight-in", ParkingPositionType.StraightIn],
  ["Angled", ParkingPositionType.Angled],
  ["Straight-in taxi-through", ParkingPositionType.StraightInTaxiThrough],
  ["Angled taxi-through", ParkingPositionType.AngledTaxiThrough],
];

const GUIDANCE: [string, ParkingAssistance][] = [
  ["VDGS", ParkingAssistance.Vdgs],
  ["Marshaller", ParkingAssistance.Marshaller],
  ["VDGS or marshaller", ParkingAssistance.VdgsOrMarshaller],
  ["No guidance", ParkingAssistance.None],
];

const FUEL: [string, FuelingOption][] = [
  ["Hydrant", FuelingOption.Hydrant],
  ["Truck", FuelingOption.Truck],
  ["No fuelling", FuelingOption.None],
];

type Row = { title: string; note?: string; cells: { label: string; stand: SceneStand; aircraft: StandAircraft }[] };

type MatrixProps = {
  columns: string[];
  rows: Row[];
};

function Matrix({ columns, rows }: MatrixProps) {
  return (
    <table className="border-separate border-spacing-x-3 border-spacing-y-4 text-start">
      <thead>
        <tr>
          <th />
          {columns.map((column) => (
            <th
              key={column}
              scope="col"
              className="w-24 align-bottom text-xs font-semibold text-gray-700 dark:text-gray-200"
            >
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.title}>
            <th scope="row" className="w-40 text-start align-middle">
              <span className="block text-sm font-semibold text-gray-900 dark:text-white">{row.title}</span>
              {row.note !== undefined && (
                <span className="block text-xs font-normal text-gray-500 dark:text-gray-400">{row.note}</span>
              )}
            </th>
            {row.cells.map((cell) => (
              <td key={cell.label} aria-label={cell.label}>
                <StandIllustration stand={cell.stand} aircraft={cell.aircraft} className="h-32 w-24" />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function ByAircraft() {
  return (
    <Matrix
      columns={SETUPS.map(([label]) => label)}
      rows={AIRCRAFT.map(([aircraft, title, note]) => ({
        title,
        note,
        cells: SETUPS.map(([label, stand]) => ({ label: `${title}, ${label}`, stand, aircraft })),
      }))}
    />
  );
}

type ByBoardingProps = {
  location: GateLocation;
};

function ByBoarding({ location }: ByBoardingProps) {
  return (
    <Matrix
      columns={STAND_TYPES.map(([label]) => label)}
      rows={BOARDING.map(([title, stand]) => ({
        title,
        cells: STAND_TYPES.map(([label, type]) => ({
          label: `${title}, ${label}`,
          stand: { ...stand, location, type },
          aircraft: StandAircraft.SingleAisle,
        })),
      }))}
    />
  );
}

function ByGuidance() {
  return (
    <Matrix
      columns={FUEL.map(([label]) => label)}
      rows={GUIDANCE.map(([title, assistance]) => ({
        title,
        cells: FUEL.map(([label, fuelingOptions]) => ({
          label: `${title}, ${label}`,
          stand: { ...GATE, assistance, fuelingOptions },
          aircraft: StandAircraft.SingleAisle,
        })),
      }))}
    />
  );
}

const meta = {
  title: "Current flight/Briefing/Preflight/Stand drawing",
  component: StandIllustration,
  args: { stand: GATE, aircraft: StandAircraft.WideBody, className: "h-32 w-24" },
  parameters: {
    docs: {
      description: {
        component:
          "The parking stand tile's drawing: the stand from above, at true scale, with the flight's aircraft parked on it. The airframe's type code picks a silhouette where one exists (turboprop, the two regional jets, 747, A340, A380); otherwise heavy and super aircraft get the wide-body twin and the rest the single-aisle twin. Each aircraft fills the tile, so a larger one is drawn at a smaller scale and the equipment shrinks with it, while the marshaller and the VDGS keep their size so they read on a phone. The stand's own data draws the rest: the terminal facing a gate stand or alongside a taxi-through one, a service road and light mast at a remote stand, the air bridge at the front door, stairs at the front door, or at the rear one when a bridge serves the front, a bus or a painted walkway, VDGS or a marshaller, and a hydrant dispenser or a fuel truck at the right wing. It is decoration: every fact it shows is also written beside it.",
      },
    },
  },
} satisfies Meta<typeof StandIllustration>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Single: Story = {
  parameters: {
    docs: { description: { story: "One drawing at its size in the card: a wide-body at a gate with an air bridge." } },
  },
};

export const EveryAircraft: Story = {
  render: () => <ByAircraft />,
  parameters: {
    docs: {
      description: {
        story: "Every silhouette at six common setups, with the type codes that pick it.",
      },
    },
  },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);

    await expect(canvas.getAllByRole("cell")).toHaveLength(AIRCRAFT.length * SETUPS.length);
  },
};

export const GateBoarding: Story = {
  render: () => <ByBoarding location={GateLocation.Gate} />,
  parameters: {
    docs: {
      description: {
        story:
          "Gate stands, every boarding against every stand type. Taxi-through gates put the terminal alongside and run the line out ahead of the nose.",
      },
    },
  },
};

export const RemoteBoarding: Story = {
  render: () => <ByBoarding location={GateLocation.Remote} />,
  parameters: {
    docs: {
      description: {
        story:
          "Remote stands, every boarding against every stand type. No bridge is drawn away from a terminal, even when the stand lists one.",
      },
    },
  },
};

export const GuidanceAndFuel: Story = {
  render: () => <ByGuidance />,
  parameters: {
    docs: { description: { story: "Guidance against fuelling at a gate stand with an air bridge." } },
  },
};
