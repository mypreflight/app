import {
  BridgeAvailability,
  DeicingCapability,
  FuelingOption,
  GroundUnitAvailability,
  ParkingAssistance,
  type ParkingPosition,
  ParkingPositionType,
  ParkingSpotType,
  StairsBoarding,
} from "~/features/parking-position/model/parkingPosition.model";
import type { StandFactGroup, StandSummary } from "~/features/parking-position/model/standFacts.model";

const stairsText: Record<StairsBoarding, string> = {
  [StairsBoarding.No]: "No stairs",
  [StairsBoarding.WithBusTransport]: "Stairs with bus",
  [StairsBoarding.WithPassengerWalking]: "Stairs with walk",
  [StairsBoarding.WithBusOrPassengerWalking]: "Stairs with bus or walk",
};

export const positionText: Record<ParkingPositionType, string> = {
  [ParkingPositionType.Angled]: "Angled",
  [ParkingPositionType.StraightIn]: "Straight-in",
  [ParkingPositionType.AngledTaxiThrough]: "Angled taxi-through",
  [ParkingPositionType.StraightInTaxiThrough]: "Straight-in taxi-through",
};

const spotText: Record<ParkingSpotType, string> = {
  [ParkingSpotType.Passenger]: "Passenger",
  [ParkingSpotType.Cargo]: "Cargo",
  [ParkingSpotType.Other]: "Other spot",
};

const assistanceText: Record<ParkingAssistance, string> = {
  [ParkingAssistance.None]: "No guidance",
  [ParkingAssistance.Vdgs]: "VDGS",
  [ParkingAssistance.Marshaller]: "Marshaller",
  [ParkingAssistance.VdgsOrMarshaller]: "VDGS or marshaller",
};

const fuelText: Record<FuelingOption, string> = {
  [FuelingOption.None]: "No fuelling",
  [FuelingOption.Truck]: "Fuel truck",
  [FuelingOption.Hydrant]: "Fuel hydrant",
};

const deicingText: Record<DeicingCapability, string> = {
  [DeicingCapability.No]: "No de-icing",
  [DeicingCapability.Possible]: "De-icing possible",
  [DeicingCapability.Recommended]: "De-icing recommended",
  [DeicingCapability.Mandatory]: "De-icing mandatory",
};

const boardingStairsText: Record<StairsBoarding, string> = {
  [StairsBoarding.No]: "",
  [StairsBoarding.WithBusTransport]: "stairs with bus",
  [StairsBoarding.WithPassengerWalking]: "stairs with walk",
  [StairsBoarding.WithBusOrPassengerWalking]: "stairs with bus or walk",
};

const guidanceText: Record<ParkingAssistance, string> = {
  [ParkingAssistance.None]: "None",
  [ParkingAssistance.Vdgs]: "VDGS",
  [ParkingAssistance.Marshaller]: "Marshaller",
  [ParkingAssistance.VdgsOrMarshaller]: "VDGS or marshaller",
};

const fuellingText: Record<FuelingOption, string> = {
  [FuelingOption.None]: "None",
  [FuelingOption.Truck]: "Truck",
  [FuelingOption.Hydrant]: "Hydrant",
};

function boardingText(stand: ParkingPosition): string {
  const bridge = stand.bridge === BridgeAvailability.Yes;
  const stairs = boardingStairsText[stand.stairs];

  if (bridge) {
    return stairs === "" ? "Air bridge" : `Air bridge and ${stairs}`;
  }

  return stairs === "" ? "None" : stairs.charAt(0).toUpperCase() + stairs.slice(1);
}

function groundUnitText(unit: string, value: GroundUnitAvailability): string {
  const suffix: Record<GroundUnitAvailability, string> = {
    [GroundUnitAvailability.No]: "",
    [GroundUnitAvailability.Bridge]: " from bridge",
    [GroundUnitAvailability.Standalone]: " standalone",
    [GroundUnitAvailability.Both]: " bridge or standalone",
  };
  return value === GroundUnitAvailability.No ? `No ${unit}` : `${unit}${suffix[value]}`;
}

export function maxWingspanText(stand: ParkingPosition): string | null {
  const maxWingspan = stand.maxWingspan ?? null;

  return maxWingspan === null ? null : `Wingspan up to ${maxWingspan} m`;
}

function sizeGroups(stand: ParkingPosition): StandFactGroup[] {
  const maxWingspan = stand.maxWingspan ?? null;

  if (maxWingspan === null) {
    return [];
  }

  return [{ label: "Wingspan", facts: [{ text: `Up to ${maxWingspan} m`, available: true }] }];
}

export function standFactGroups(stand: ParkingPosition): StandFactGroup[] {
  const hasBridge = stand.bridge === BridgeAvailability.Yes;

  return [
    {
      label: "Boarding",
      facts: [
        { text: hasBridge ? "Air bridge" : "No air bridge", available: hasBridge },
        { text: stairsText[stand.stairs], available: stand.stairs !== StairsBoarding.No },
      ],
    },
    {
      label: "Handling",
      facts: [
        { text: positionText[stand.type], available: true },
        { text: spotText[stand.spotType], available: true },
        { text: assistanceText[stand.assistance], available: stand.assistance !== ParkingAssistance.None },
      ],
    },
    ...sizeGroups(stand),
    {
      label: "Services",
      facts: [
        { text: groundUnitText("GPU", stand.gpu), available: stand.gpu !== GroundUnitAvailability.No },
        { text: groundUnitText("PCA", stand.pca), available: stand.pca !== GroundUnitAvailability.No },
        { text: fuelText[stand.fuelingOptions], available: stand.fuelingOptions !== FuelingOption.None },
        { text: deicingText[stand.deicing], available: stand.deicing !== DeicingCapability.No },
      ],
    },
  ];
}

export function standSummary(stand: ParkingPosition): StandSummary {
  return {
    facts: [
      { label: "Boarding", value: boardingText(stand) },
      { label: "Guidance", value: guidanceText[stand.assistance] },
      { label: "Parking", value: positionText[stand.type] },
      { label: "Fuel", value: fuellingText[stand.fuelingOptions] },
    ],
    services: [
      stand.gpu === GroundUnitAvailability.No ? null : groundUnitText("GPU", stand.gpu),
      stand.pca === GroundUnitAvailability.No ? null : groundUnitText("PCA", stand.pca),
      stand.deicing === DeicingCapability.No ? null : deicingText[stand.deicing],
    ].filter((service): service is string => service !== null),
  };
}
