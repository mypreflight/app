import type { AircraftPlan, PlanBox, PlanPoint } from "~/features/parking-position/model/standAircraft.model";

export type StandVdgs = { mount: "facade" | "pole"; at: PlanPoint };

export type StandBridge = {
  fixed: string;
  rotunda: PlanPoint;
  outerTunnel: string;
  innerTunnel: string;
  wheels: string;
  cab: string;
};

export type StandScene = {
  width: number;
  height: number;
  scale: number;
  radius: number;
  plan: AircraftPlan;
  angle: number;
  placement: string;
  shadowPlacement: string;
  shadowOffset: string;
  terminal: "facing" | "alongside" | null;
  serviceRoad: number | null;
  topTaxiLane: boolean;
  lightMast: boolean;
  taxiLines: string;
  exitArrow: boolean;
  safetyLines: string;
  walkway: string | null;
  walkwayDoor: PlanBox | null;
  hydrantPit: PlanPoint | null;
  dispenser: PlanBox | null;
  tanker: PlanBox | null;
  bus: PlanBox | null;
  stairs: { door: PlanPoint; length: number } | null;
  equipmentShadow: string;
  bridge: StandBridge | null;
  vdgs: StandVdgs | null;
  marshaller: PlanPoint | null;
};
