import { type Airport, Continent, DataQuality, OsmPullStatus } from "~/features/airport/model/airport.model";
import {
  type CorrectableGroundDetail,
  type GroundCorrection,
  GroundCorrectionStatus,
  type GroundDetail,
  type GroundDetailPullState,
  GroundSection,
} from "~/features/ground-detail/model/groundDetail.model";
import type { GroundItem } from "~/features/ground-detail/model/groundItem.model";
import { toGroundItems } from "~/features/ground-detail/model/mapper/groundItems.mapper";
import detail from "./warsaw-ground-detail.json";

const PULLED_AT = "2026-12-23T12:32:00.000Z";
const MOVED_BY = { id: "721ab705-8608-4386-86b4-2f391a3655a7", name: "Alice Doe" };

export const warsaw: Airport = {
  id: "616cbdd7-ccfc-4687-8cf6-1e7236435046",
  icaoCode: "EPWA",
  iataCode: "WAW",
  city: { id: "4b0a2c1e-7d53-4f0e-9a5b-1c8de0f7a321", name: "Warsaw" },
  name: "Warsaw Chopin",
  country: { code: "PL", name: "Poland" },
  timezone: "Europe/Warsaw",
  continent: Continent.Europe,
  dataQuality: DataQuality.Flagship,
  location: { latitude: 52.16574, longitude: 20.96712 },
  shape: null,
};

export const warsawGround = detail as unknown as GroundDetail;

export const movedWindsock: GroundCorrection = {
  id: "0b6ff0a5-8c39-4b1f-9d0c-6f0f2f3c7b51",
  section: GroundSection.Windsocks,
  elementId: "node/6213410524",
  lines: [[[20.953105, 52.170842]]],
  status: GroundCorrectionStatus.Current,
  correctedAt: "2026-12-23T12:50:00.000Z",
  correctedBy: MOVED_BY,
};

export const redrawnHoldingPoint: GroundCorrection = {
  id: "1d2f7a90-54a7-4b7e-8a52-3f7f0a3f9c14",
  section: GroundSection.HoldingPoints,
  elementId: "node/31723891",
  lines: [[[20.946121, 52.17032]]],
  status: GroundCorrectionStatus.Changed,
  correctedAt: "2026-12-23T12:45:00.000Z",
  correctedBy: MOVED_BY,
};

export const unmappedPapi: GroundCorrection = {
  id: "2e4c8b13-7f0d-4c61-b9d5-8a6e1b2c4d77",
  section: GroundSection.Papis,
  elementId: "node/6213410500",
  lines: [[[20.976912, 52.156204]]],
  status: GroundCorrectionStatus.Gone,
  correctedAt: "2026-12-23T12:40:00.000Z",
  correctedBy: null,
};

export const correctedWarsaw: CorrectableGroundDetail = {
  pulledAt: PULLED_AT,
  imported: warsawGround,
  corrections: [movedWindsock, redrawnHoldingPoint, unmappedPapi],
};

export const warsawItems: GroundItem[] = toGroundItems(correctedWarsaw);

export function warsawItem(elementId: string): GroundItem {
  const item = warsawItems.find(({ id }) => id === elementId);
  if (item === undefined) {
    throw new Error(`The Warsaw fixture holds no ${elementId}.`);
  }
  return item;
}

export function groundPull(changes: Partial<GroundDetailPullState> = {}): GroundDetailPullState {
  return {
    airportId: warsaw.id,
    status: OsmPullStatus.Idle,
    elapsedSeconds: null,
    attempt: null,
    failure: null,
    stored: {
      pulledAt: PULLED_AT,
      counts: Object.fromEntries(
        Object.values(GroundSection).map((section) => [section, warsawGround[section].length]),
      ) as Record<GroundSection, number>,
    },
    ...changes,
  };
}
