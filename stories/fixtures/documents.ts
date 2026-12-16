import { UldType } from "~/features/cargo-hold/model/cargoHold.model";
import {
  BaggageSource,
  type CargoShipmentEntry,
  type CargoUnitEntry,
  CargoUnitKind,
  ColdChainReasonKind,
  ColdChainRegime,
  ColdChainRisk,
  ColdChainSolution,
  Commodity,
  ContentClass,
  type FlightCargoManifest,
  ShipmentStatus,
  SpecialHandlingCode,
  TransferRole,
} from "~/features/cargo-manifest/model/cargoManifest.model";
import { DelayReasonCode, DelayReportStatus, DelayRequest } from "~/features/delay/model/delay.model";
import { Diversion, DiversionReason, DiversionSeverity } from "~/features/diversion/model/diversion.model";
import {
  Emergency,
  EmergencyCategory,
  EmergencyIntention,
  EmergencyThreatLevel,
  EmergencyUrgency,
} from "~/features/emergency/model/emergency.model";
import {
  type CrewMember,
  type Flight,
  type FlightEvent,
  FlightEventScope,
  FlightEventType,
  type FlightOfp,
  GroundServiceSource,
  type Pilot,
} from "~/features/flight/model/flight.model";
import type { FlightNotoc } from "~/features/notoc/model/notoc.model";
import type { ServiceStubs } from "../support/api";
import { natAirports, natApi, natFlight } from "./briefing";
import passengerNotoc from "./passenger-notoc.json";

const MINUTE = 60_000;

export const natCaptain: Pilot = {
  id: "fcf6f4bc-290d-43a9-843c-409cd47e143d",
  name: "Rick Doe",
  pilotLicenseId: "PL-0042",
  totalFlightTime: 1240,
};

const OPERATIONS = { id: "0b7e5c2a-6f41-4d8e-9a3b-2c1f7e9d4a60", name: "Alice Doe" };
const CAPTAIN = { id: natCaptain.id, name: natCaptain.name };

export function captainedBy(flight: Flight, pilot: Pilot): Flight {
  return Object.assign(Object.create(Object.getPrototypeOf(flight)) as Flight, flight, { pilot });
}

const OFP_CONTENT = [
  '<div style="line-height:14px;font-size:13px"><pre><b>[ OFP ]',
  "--------------------------------------------------------------------</b>",
  "DLH82     15DEC2026    EDDF-KJFK   A339 D-AIMK  RELEASE 0915 15DEC26",
  "OFP 2   FRANKFURT RHEIN/MAIN-NEW YORK JFK",
  "",
  "  ATC C/S   DLH82        EDDF/FRA   KJFK/JFK      CRZ SYS      CI 30",
  "15DEC2026   D-AIMK       1035/1055  1640/1655     GND DIST      3591",
  "A330-900 / TRENT 7000-72            STA  1705     AIR DIST      3920",
  "",
  "MAXIMUM    TOW 251900  LAW 191000  ZFW 181000     AVG WIND   281/046",
  "ESTIMATED  TOW 249390  LAW 210380  ZFW 201491     AVG W/C       M038",
  "",
  "ALTN KBOS                                         TKOF ALTN  .......",
  "--------------------------------------------------------------------",
  "         PLANNED FUEL",
  "---------------------------------",
  "FUEL           ARPT   FUEL   TIME",
  "---------------------------------",
  "TRIP            JFK  39010   0745",
  "CONT 3%               1170   0014",
  "ALTN            BOS   4890   0042",
  "FINRES                2985   0030",
  "---------------------------------",
  "BLOCK FUEL          51655",
  "</pre></div>",
].join("\n");

const RUNWAY_ANALYSIS = [
  "TAKEOFF AND LANDING REPORT DLH82 EDDF-KJFK 15DEC26",
  "TLR-1 SEQ-162595447 15DEC26 0915Z",
  "A/C D-AIMK  A330-900 TRENT 7000-72",
  "",
  "/// TAKEOFF DATA ///",
  "",
  "APT   PRWY  POAT PWIND  PQNH  PMRTW FLP MT V1 VR V2 PTOW MFPTW LIMIT",
  "EDDF  07C   04.0 070M06 1021  2519  1   30 61 64 68 2494 2519  AFM",
  "",
  "/// LANDING DATA ///",
  "",
  "APT   PRWY  POAT PWIND  PQNH  PLW   FLP  VREF  LIMIT",
  "KJFK  04R   06.0 050M09 1017  2104  FULL 136   FLD",
].join("\n");

export const natOfp: FlightOfp = {
  ofpContent: OFP_CONTENT,
  ofpDocumentUrl: "https://www.simbrief.com/ofp/flightplans/EDDFKJFK_PDF_1765790100.pdf",
  runwayAnalysis: RUNWAY_ANALYSIS,
};

export function natNotoc(): FlightNotoc {
  const notoc = structuredClone(passengerNotoc) as unknown as FlightNotoc;
  const { document } = notoc;

  return {
    ...notoc,
    flightId: natFlight().id,
    document: {
      ...document,
      header: {
        ...document.header,
        flightNumber: "LH82",
        aircraftType: "A339",
        aircraftRegistration: "D-AIMK",
        operatorName: "Deutsche Lufthansa AG",
        stationOfLoading: "FRA",
        stationOfLoadingCity: "Frankfurt",
      },
      specialLoads: document.specialLoads.map((load) => ({ ...load, unloadingAirport: "JFK" })),
    },
  };
}

function shipment(
  awb: string,
  commodity: Commodity,
  description: string,
  grossKg: number,
  shc: SpecialHandlingCode[] = [],
): CargoShipmentEntry {
  return {
    awb,
    commodity,
    description,
    pieces: Math.max(1, Math.round(grossKg / 120)),
    grossKg,
    volumeM3: Math.round(grossKg / 16) / 10,
    shc,
    shipper: "Rhein-Main Logistik GmbH",
    consignee: "Hudson Freight Services Inc",
    origin: "FRA",
    destination: "JFK",
    transferRole: TransferRole.Local,
    onwardCarrier: null,
    onwardFlightNumber: null,
    connectionMinutes: null,
    connectionAtRisk: false,
    dangerousGoods: null,
    coldChain: null,
    status: ShipmentStatus.Loaded,
    offloadReason: null,
    offloadedFromPosition: null,
  };
}

function unit(uldCode: string, uldType: UldType, tareKg: number, contents: CargoShipmentEntry[]): CargoUnitEntry {
  return {
    kind: CargoUnitKind.Uld,
    uldCode,
    uldType,
    loadingPosition: null,
    compartment: null,
    deck: null,
    tareKg,
    grossKg: contents.reduce((sum, entry) => sum + entry.grossKg, 0),
    volumeM3: uldType === UldType.Pmc ? 10.7 : 4.3,
    contentClass: ContentClass.Cargo,
    beyondDestination: null,
    sealed: false,
    bagCount: null,
    priority: false,
    shipments: contents,
  };
}

const VACCINES: CargoShipmentEntry = {
  ...shipment("020-55120945", Commodity.Vaccines, "Influenza vaccines, chilled", 412, [
    SpecialHandlingCode.Pharmaceuticals,
    SpecialHandlingCode.Cool,
  ]),
  coldChain: {
    regime: ColdChainRegime.Col,
    minC: 2,
    maxC: 8,
    solution: ColdChainSolution.Passive,
    setPointC: null,
    enduranceHours: 96,
    exposureHours: 11.5,
    marginHours: 84.5,
    risk: ColdChainRisk.Low,
    reason: { kind: ColdChainReasonKind.WithinMargin },
  },
};

const BAGGAGE: CargoUnitEntry = {
  ...unit("AKE51804LH", UldType.Ake, 82, []),
  grossKg: 1920,
  contentClass: ContentClass.Baggage,
  bagCount: 96,
};

const CARGO_UNITS: CargoUnitEntry[] = [
  unit("PMC73012LH", UldType.Pmc, 110, [
    shipment("020-55120912", Commodity.AutoParts, "Gearbox assemblies", 1450),
    shipment("020-55120923", Commodity.MachineTools, "CNC spindle heads", 980),
  ]),
  unit("AKE41207LH", UldType.Ake, 82, [VACCINES]),
  BAGGAGE,
];

export const natCargoManifest: FlightCargoManifest = {
  flightId: natFlight().id,
  holdVariant: null,
  cargoKg: 3034,
  containerCount: 3,
  bulkLotCount: 0,
  shipmentCount: 3,
  dangerousGoodsCount: 0,
  worstColdChainRisk: ColdChainRisk.Low,
  cargoAircraftOnlyCount: 0,
  transferCount: 0,
  tightestConnectionMinutes: null,
  baggageKg: 2002,
  bagCount: 96,
  baggageSource: BaggageSource.Reconciled,
  compartmentLoad: [],
  segregationAdvisories: [],
  units: CARGO_UNITS,
};

function onlyStatus(manifest: FlightCargoManifest, status: ShipmentStatus): FlightCargoManifest {
  const units = manifest.units.map((entry) => ({
    ...entry,
    shipments: entry.shipments.filter((loaded) => loaded.status === status),
  }));

  return { ...manifest, units, shipmentCount: units.reduce((sum, entry) => sum + entry.shipments.length, 0) };
}

function crewMember(role: string, name: string): CrewMember {
  const handle = name.toLowerCase().replace(/\s+/g, ".");

  return {
    id: `${role}-${handle}`,
    name,
    email: `${handle}@example.com`,
    operatorId: "40b1b34e-aea1-4cec-acbe-f2bf97c06d7d",
    role,
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

export const natCrew: CrewMember[] = [
  crewMember("fo", "Felix Wagner"),
  crewMember("fo", "Julia Schneider"),
  crewMember("pu", "Claudia Richter"),
  ...[
    "Anna Schulz",
    "Lukas Braun",
    "Marie Zimmermann",
    "Paul Hartmann",
    "Laura Koch",
    "Tim Lange",
    "Sophie Krause",
    "Jan Schmitt",
    "Hannah Werner",
    "Niklas Meier",
    "Lea Lehmann",
  ].map((name) => crewMember("fa", name)),
];

function logEntry(
  id: string,
  type: FlightEventType,
  at: Date,
  actor: FlightEvent["actor"],
  scope: FlightEventScope,
  payload: FlightEvent["payload"] = {},
): FlightEvent {
  return { id, scope, type, payload, actor, createdAt: at };
}

export function natEvents(flight: Flight): FlightEvent[] {
  const offBlock = flight.timesheet.actual?.offBlockTime ?? flight.timesheet.scheduled.offBlockTime;
  const takeoff = flight.timesheet.actual?.takeoffTime ?? flight.timesheet.scheduled.takeoffTime;
  const before = (minutes: number) => new Date(offBlock.getTime() - minutes * MINUTE);

  return [
    logEntry("event-1", FlightEventType.FlightWasCreated, before(240), OPERATIONS, FlightEventScope.Operations),
    logEntry(
      "event-2",
      FlightEventType.PreliminaryLoadsheetWasUpdated,
      before(150),
      OPERATIONS,
      FlightEventScope.Operations,
    ),
    logEntry("event-3", FlightEventType.PilotCheckedIn, before(90), CAPTAIN, FlightEventScope.User),
    logEntry("event-4", FlightEventType.BoardingWasStarted, before(45), CAPTAIN, FlightEventScope.User, {
      source: GroundServiceSource.Gsx,
    }),
    logEntry("event-5", FlightEventType.BoardingWasFinished, before(6), CAPTAIN, FlightEventScope.User),
    logEntry("event-6", FlightEventType.OffBlockWasReported, offBlock, CAPTAIN, FlightEventScope.User),
    logEntry("event-7", FlightEventType.TakeoffWasReported, takeoff, null, FlightEventScope.System),
  ];
}

export function natDelayRequest(flight: Flight): DelayRequest {
  const offBlock = flight.timesheet.actual?.offBlockTime ?? flight.timesheet.scheduled.offBlockTime;
  const after = (minutes: number) => new Date(offBlock.getTime() + minutes * MINUTE).toISOString();

  return new DelayRequest({
    id: "3e8f1c6a-7b2d-4a95-8c04-6d1e9f2b7a35",
    flightId: flight.id,
    totalDelayMinutes: 18,
    allocatedMinutes: 15,
    isReconciled: false,
    isSettled: false,
    createdAt: after(1),
    reports: [
      {
        id: "a1c7e5f3-2b9d-4e68-9f14-8d3b6a0c2e71",
        delayMinutes: 10,
        reasonCode: DelayReasonCode.AtcStartup,
        freeText: "Startup held for the NAT entry slot.",
        status: DelayReportStatus.Accepted,
        reportedBy: CAPTAIN,
        decidedBy: OPERATIONS,
        rejectionReason: null,
        decidedAt: after(20),
        createdAt: after(4),
      },
      {
        id: "b5d2f8a4-6c1e-4b37-a9e2-1f7c4d8b3e06",
        delayMinutes: 5,
        reasonCode: DelayReasonCode.Fuelling,
        freeText: "Fuel truck arrived late at the stand.",
        status: DelayReportStatus.Pending,
        reportedBy: CAPTAIN,
        decidedBy: null,
        rejectionReason: null,
        decidedAt: null,
        createdAt: after(6),
      },
    ],
  });
}

const GANDER = natAirports.get("8b47e2d1-3f96-4c58-b0a7-6d2e9f1c4a83");
const MID_ATLANTIC = { latitude: 53.5, longitude: -40 };

export function natEmergency(): Emergency {
  return new Emergency({
    id: "7c4e2a9f-1d6b-4f83-b5a0-9e3c8d1f6b27",
    urgency: EmergencyUrgency.PanPan,
    threatLevel: EmergencyThreatLevel.High,
    category: EmergencyCategory.MedicalEmergency,
    squawk: null,
    intention: EmergencyIntention.Divert,
    lastKnownPosition: MID_ATLANTIC,
    soulsOnBoard: 363,
    fuelEnduranceMinutes: 240,
    dangerousGoodsOnBoard: [],
    freeText: "Passenger with a suspected stroke in 34C, doctor on board assisting.",
    declarationTime: new Date(Date.now() - 18 * MINUTE).toISOString(),
    reportedBy: CAPTAIN,
    resolvedAt: null,
    resolvedBy: null,
  });
}

export function natDiversion(): Diversion {
  if (GANDER === undefined) {
    throw new Error("Gander is missing from the NAT airports.");
  }

  return new Diversion({
    id: "e2b9d4c7-5a1f-4e36-8b70-3c6f1a9d2e58",
    severity: DiversionSeverity.Warning,
    reason: DiversionReason.Medical,
    freeText: "Diverting to Gander for the medical emergency, ambulance requested on arrival.",
    position: MID_ATLANTIC,
    notifySecurityOnGround: false,
    notifyMedicalOnGround: true,
    notifyFirefightersOnGround: false,
    airport: GANDER,
    decisionTime: new Date(Date.now() - 15 * MINUTE).toISOString(),
    estimatedTimeAtDestination: new Date(Date.now() + 70 * MINUTE).toISOString(),
  });
}

export const documentApi: ServiceStubs = {
  ...natApi,
  flightService: {
    ...natApi.flightService,
    fetchOfpByFlightId: async () => natOfp,
    fetchCrewByFlightId: async () => natCrew,
  },
  notocService: {
    fetchByFlightId: async () => natNotoc(),
  },
  cargoManifestService: {
    fetchByFlightId: async (_flightId: string, status?: ShipmentStatus) =>
      status === undefined ? natCargoManifest : onlyStatus(natCargoManifest, status),
  },
};
