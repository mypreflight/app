import {
  BridgeAvailability,
  FuelingOption,
  GateLocation,
  ParkingAssistance,
  type ParkingPosition,
  ParkingPositionType,
  StairsBoarding,
} from "~/features/parking-position/model/parkingPosition.model";
import {
  AIRCRAFT_PLANS,
  type AircraftPlan,
  type PlanBox,
  type PlanPoint,
  type StandAircraft,
} from "~/features/parking-position/model/standAircraft.model";
import type { StandBridge, StandScene, StandVdgs } from "~/features/parking-position/model/standScene.model";

export type SceneStand = Pick<
  ParkingPosition,
  "location" | "bridge" | "stairs" | "type" | "assistance" | "fuelingOptions"
>;

const BASE_WIDTH = 46;
const BASE_HEIGHT = 61.33;
const PLATE_RADIUS = 5.75;
const ANGLED_TURN = -22;
const WALL_DEPTH = 7;
const WALL_SIDE = 6.5;
const TAXI_LANE = 58.6;
const TOP_TAXI_LANE = 2.5;
const WALKWAY_WIDTH = 2.4;
const SHADOW_OFFSET: PlanPoint = [0.9, 1.3];

const WALKING = new Set([StairsBoarding.WithPassengerWalking, StairsBoarding.WithBusOrPassengerWalking]);
const BUSSING = new Set([StairsBoarding.WithBusTransport, StairsBoarding.WithBusOrPassengerWalking]);
const THROUGH = new Set([ParkingPositionType.AngledTaxiThrough, ParkingPositionType.StraightInTaxiThrough]);
const ANGLED = new Set([ParkingPositionType.Angled, ParkingPositionType.AngledTaxiThrough]);
const VDGS = new Set([ParkingAssistance.Vdgs, ParkingAssistance.VdgsOrMarshaller]);
const MARSHALLER = new Set([ParkingAssistance.Marshaller, ParkingAssistance.VdgsOrMarshaller]);

function figure(value: number): string {
  return String(Number(value.toFixed(2)));
}

function pair([x, y]: PlanPoint): string {
  return `${figure(x)} ${figure(y)}`;
}

function polygon(points: PlanPoint[]): string {
  return `M${points.map(pair).join("L")}Z`;
}

export function boxPath([x0, y0, x1, y1]: PlanBox): string {
  return polygon([
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ]);
}

function band(from: PlanPoint, to: PlanPoint, half: number): string {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
  const nx = (-(to[1] - from[1]) / length) * half;
  const ny = ((to[0] - from[0]) / length) * half;

  return polygon([
    [from[0] + nx, from[1] + ny],
    [to[0] + nx, to[1] + ny],
    [to[0] - nx, to[1] - ny],
    [from[0] - nx, from[1] - ny],
  ]);
}

function shifted([x0, y0, x1, y1]: PlanBox, dy: number): PlanBox {
  return [x0, y0 + dy, x1, y1 + dy];
}

type NoseLayout = {
  alongside: boolean;
  angled: boolean;
  through: boolean;
  gate: boolean;
};

function noseOf(plan: AircraftPlan, layout: NoseLayout) {
  const k = plan.scale;
  const width = BASE_WIDTH * k;
  const gateY = WALL_DEPTH * k + 4 + k;
  const tilt = (-ANGLED_TURN * Math.PI) / 180;

  if (layout.alongside) {
    return [WALL_SIDE * k + plan.halfSpan + 2, 10 * k] as const;
  }

  if (layout.angled) {
    return [width - 0.5 - (plan.halfSpan * Math.cos(tilt) + plan.tipStation * Math.sin(tilt)), gateY + k] as const;
  }

  if (layout.through) {
    return [width / 2, 11 * k] as const;
  }

  return [width / 2, layout.gate ? gateY : gateY + k] as const;
}

function walkwayBars(route: PlanPoint[], k: number): string {
  const bars: string[] = [];

  for (let index = 0; index < route.length - 1; index++) {
    const from = route[index];
    const to = route[index + 1];
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const ux = (to[0] - from[0]) / length;
    const uy = (to[1] - from[1]) / length;

    for (let distance = 0.4 * k; distance < length - 0.2 * k; distance += 1.05 * k) {
      const start: PlanPoint = [from[0] + ux * distance, from[1] + uy * distance];
      bars.push(band(start, [start[0] + ux * 0.5 * k, start[1] + uy * 0.5 * k], (WALKWAY_WIDTH * k) / 2));
    }
  }

  return bars.join("");
}

export function standScene(stand: SceneStand, aircraft: StandAircraft): StandScene {
  const plan = AIRCRAFT_PLANS[aircraft];
  const k = plan.scale;
  const width = BASE_WIDTH * k;
  const height = BASE_HEIGHT * k;
  const gate = stand.location === GateLocation.Gate;
  const through = THROUGH.has(stand.type);
  const angled = ANGLED.has(stand.type);
  const facing = gate && !through;
  const alongside = gate && through;
  const bridged = gate && stand.bridge === BridgeAvailability.Yes;
  const angle = angled ? ANGLED_TURN : 0;
  const nose = noseOf(plan, { alongside, angled, through, gate });
  const wallY = WALL_DEPTH * k;
  const wallX = WALL_SIDE * k;
  const taxiY = TAXI_LANE * k;
  const radians = (angle * Math.PI) / 180;
  const cos = Math.cos(radians);
  const sin = Math.sin(radians);
  const place = ([x, y]: PlanPoint): PlanPoint => [nose[0] + x * cos - y * sin, nose[1] + x * sin + y * cos];
  const aft: PlanPoint = [-sin, cos];

  const wheel = place([0, 5 * k]);
  const behind = place([0, plan.length + 3.5 * k]);
  const turnEnd: PlanPoint = [behind[0] + 12 * k, taxiY];
  const leadIn = `M${pair(wheel)}L${pair(behind)}C${pair([behind[0] + aft[0] * 4 * k, behind[1] + aft[1] * 4 * k])} ${pair([turnEnd[0] - 6 * k, taxiY])} ${pair(turnEnd)}`;
  const ahead = place([0, -5 * k]);
  const exit = through
    ? `M${pair(wheel)}L${pair(ahead)}C${pair([ahead[0] - aft[0] * 3 * k, ahead[1] - aft[1] * 3 * k])} ${pair([ahead[0] - 5 * k, TOP_TAXI_LANE * k])} ${pair([ahead[0] - 11 * k, TOP_TAXI_LANE * k])}`
    : "";
  const edge = plan.halfSpan + 2.5 * k;

  const stairs = stand.stairs !== StairsBoarding.No;
  const walks = stairs && WALKING.has(stand.stairs);
  const buses = stairs && BUSSING.has(stand.stairs);
  const door = bridged ? plan.rearDoor : plan.frontDoor;
  const foot = place([door[0] - plan.stairsLength, door[1]]);

  let walkway: string | null = null;
  let walkwayDoor: PlanBox | null = null;

  if (walks) {
    let route: PlanPoint[];

    if (facing) {
      const tip = place([-plan.halfSpan, plan.tipStation]);
      const clear = bridged ? Math.max(1.8 * k, Math.min(tip[0], foot[0]) - 3.2 * k) : foot[0] - 1.2 * k;
      route = [foot, [clear, foot[1]], [clear, wallY]];
      walkwayDoor = [clear - 1.4 * k, wallY - 1.4 * k, clear + 1.4 * k, wallY];
    } else if (alongside) {
      route = [foot, [wallX, foot[1]]];
      walkwayDoor = [wallX - 1.4 * k, foot[1] - 1.4 * k, wallX, foot[1] + 1.4 * k];
    } else {
      route = [foot, [-1, foot[1]]];
    }

    walkway = walkwayBars(route, k);
  }

  const dispenser = stand.fuelingOptions === FuelingOption.Hydrant ? plan.dispenser : null;
  const tanker = stand.fuelingOptions === FuelingOption.Truck ? plan.tanker : null;
  const bus = buses ? shifted(plan.bus, walks && !facing ? plan.busForward : 0) : null;
  const stairsBox: PlanBox | null = stairs
    ? [door[0] - plan.stairsLength, door[1] - 1.1, door[0] - 0.2, door[1] + 1.1]
    : null;
  const equipmentShadow = [dispenser, tanker, bus, stairsBox]
    .filter((box): box is PlanBox => box !== null)
    .map(boxPath)
    .join("");

  const vdgsShown = VDGS.has(stand.assistance);
  const marshallerShown = MARSHALLER.has(stand.assistance);
  let vdgs: StandVdgs | null = null;

  if (vdgsShown) {
    vdgs = facing
      ? { mount: "facade", at: [place([0, -3])[0], 0] }
      : { mount: "pole", at: place([(through ? 4.5 : 0) * k, (through ? -3 : -6.5) * k]) };
  }

  const marshallerSpot: PlanPoint = facing
    ? [vdgsShown ? 5 : -5.5, -3.2]
    : through
      ? [-7.5, -3.4]
      : [vdgsShown ? 5 : 0, -4.6];

  return {
    width,
    height,
    scale: k,
    radius: PLATE_RADIUS * k,
    plan,
    angle,
    placement: `translate(${pair(nose)}) rotate(${figure(angle)})`,
    shadowPlacement: `translate(${pair([nose[0] + SHADOW_OFFSET[0] * k, nose[1] + SHADOW_OFFSET[1] * k])}) rotate(${figure(angle)})`,
    shadowOffset: `translate(${pair([SHADOW_OFFSET[0] * k, SHADOW_OFFSET[1] * k])})`,
    terminal: facing ? "facing" : alongside ? "alongside" : null,
    serviceRoad: facing ? 51.2 : !gate && !through ? 0.8 : null,
    topTaxiLane: through,
    lightMast: !gate,
    taxiLines: leadIn + exit,
    exitArrow: through,
    safetyLines: `M${figure(-edge)} -3L${figure(-edge)} ${figure(plan.length + 3.6)}M${figure(edge)} -3L${figure(edge)} ${figure(plan.length + 3.6)}`,
    walkway,
    walkwayDoor,
    hydrantPit: dispenser === null ? null : plan.hydrantPit,
    dispenser,
    tanker,
    bus,
    stairs: stairs ? { door, length: plan.stairsLength } : null,
    equipmentShadow,
    bridge: bridged
      ? bridgeOf(plan, { facing, wallX, wallY, cab: place([plan.frontDoor[0] - 1.6, plan.frontDoor[1]]) })
      : null,
    vdgs,
    marshaller: marshallerShown ? place([marshallerSpot[0] * k, marshallerSpot[1] * k]) : null,
  };
}

type BridgeAnchor = {
  facing: boolean;
  wallX: number;
  wallY: number;
  cab: PlanPoint;
};

function bridgeOf(plan: AircraftPlan, { facing, wallX, wallY, cab }: BridgeAnchor): StandBridge {
  const k = plan.scale;
  const rotunda: PlanPoint = facing
    ? [Math.max(5 * k, cab[0] - (12 + (k - 1) * 3.5)), wallY + 3.4 * k]
    : [wallX + 3.4 * k, cab[1] - 2.5];
  const fixed = facing ? band([rotunda[0], wallY - 0.4], rotunda, 1.1) : band([wallX - 0.4, rotunda[1]], rotunda, 1.1);
  const middle: PlanPoint = [(rotunda[0] + cab[0]) / 2, (rotunda[1] + cab[1]) / 2];
  const length = Math.hypot(cab[0] - rotunda[0], cab[1] - rotunda[1]);
  const ux = (cab[0] - rotunda[0]) / length;
  const uy = (cab[1] - rotunda[1]) / length;
  const legs: PlanPoint = [middle[0] + ux * length * 0.22, middle[1] + uy * length * 0.22];

  return {
    fixed,
    rotunda,
    outerTunnel: band(rotunda, middle, 1.45),
    innerTunnel: band(middle, [cab[0] - ux * 1.4, cab[1] - uy * 1.4], 1.25),
    wheels: band([legs[0] - uy * 1.6, legs[1] + ux * 1.6], [legs[0] + uy * 1.6, legs[1] - ux * 1.6], 0.35),
    cab: band([cab[0] - ux * 1.5, cab[1] - uy * 1.5], [cab[0] + ux * 1.4, cab[1] + uy * 1.4], 1.6),
  };
}
