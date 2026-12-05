import type { ParkingPosition } from "~/features/parking-position/model/parkingPosition.model";
import type { Terminal } from "~/features/terminal";

export type TerminalParkingPositionGroup = {
  terminal: Terminal | null;
  parkingPositions: ParkingPosition[];
};
