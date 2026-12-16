import type { Airport } from "~/features/airport";
import { Continent, DataQuality } from "~/features/airport/model/airport.model";
import { DelayReasonCode, DelayReport, DelayReportStatus } from "~/features/delay/model/delay.model";
import { Diversion, DiversionReason, DiversionSeverity } from "~/features/diversion/model/diversion.model";
import {
  DangerousGoodsClass,
  Emergency,
  EmergencyCategory,
  EmergencyIntention,
  EmergencyThreatLevel,
  EmergencyUrgency,
} from "~/features/emergency/model/emergency.model";
import bostonPhiladelphia from "./boston-philadelphia.json";

const MINUTE = 60_000;

export function wholeMinutesFromNow(minutes: number): Date {
  return new Date(Math.floor(Date.now() / MINUTE) * MINUTE + minutes * MINUTE);
}

export const captain = { id: "e0370973-b095-4180-8bf0-ab96e224bcd2", name: "Rick Doe" };

export const [boston, philadelphia, newYork] = bostonPhiladelphia.airports.map(
  ({ type, ...airport }) => airport as unknown as Airport,
);

export const newark: Airport = {
  id: "8d4b1f6e-2c7a-4e95-a3d1-6f0b9c2e5a47",
  icaoCode: "KEWR",
  iataCode: "EWR",
  city: { id: "1a6d3e8b-4c2f-4b7a-9e05-7c3f1d8a2b64", name: "Newark" },
  name: "Newark Liberty Intl",
  country: { code: "US", name: "United States of America" },
  timezone: "America/New_York",
  continent: Continent.NorthAmerica,
  dataQuality: DataQuality.Low,
  location: { latitude: 40.6925, longitude: -74.1687 },
  shape: null,
};

export const bradley: Airport = {
  id: "2e9c7a14-5b3f-4d8e-9a6c-1f7d3b0e8c52",
  icaoCode: "KBDL",
  iataCode: "BDL",
  city: { id: "7b2e5f9c-3d1a-4c8b-a6e4-9f0d2c7b1e35", name: "Windsor Locks" },
  name: "Bradley Intl",
  country: { code: "US", name: "United States of America" },
  timezone: "America/New_York",
  continent: Continent.NorthAmerica,
  dataQuality: DataQuality.Low,
  location: { latitude: 41.9389, longitude: -72.6832 },
  shape: null,
};

export const allAirports: Airport[] = [boston, philadelphia, newYork, newark, bradley];

export const engineShutdown = new Emergency({
  id: "9b2f6c1e-4a7d-4e3b-8f51-2d6c9a0e7b14",
  urgency: EmergencyUrgency.PanPan,
  threatLevel: EmergencyThreatLevel.High,
  category: EmergencyCategory.Ata72Engine,
  squawk: null,
  intention: EmergencyIntention.Return,
  lastKnownPosition: { latitude: 41.9, longitude: -71.6 },
  soulsOnBoard: 196,
  fuelEnduranceMinutes: 140,
  dangerousGoodsOnBoard: [DangerousGoodsClass.Class9Miscellaneous],
  freeText: "Engine #2 oil pressure low, engine shut down, returning to BOS.",
  declarationTime: new Date(Date.now() - 12 * MINUTE).toISOString(),
  reportedBy: captain,
  resolvedAt: null,
  resolvedBy: null,
});

export const weatherDiversion = new Diversion({
  id: "6c3e9a2d-1f5b-4a7e-b8d4-0e2f7c9a1b63",
  severity: DiversionSeverity.Caution,
  reason: DiversionReason.Weather,
  freeText: "Thunderstorms over PHL, holding fuel spent, diverting to JFK.",
  position: { latitude: 40.95, longitude: -74.2 },
  notifySecurityOnGround: false,
  notifyMedicalOnGround: false,
  notifyFirefightersOnGround: false,
  airport: newYork,
  decisionTime: new Date(Date.now() - 6 * MINUTE).toISOString(),
  estimatedTimeAtDestination: wholeMinutesFromNow(25).toISOString(),
});

export const pendingStartupDelay = new DelayReport({
  id: "4f7a2c9e-8b1d-4e6a-9c3f-5d0b8e2a7f16",
  delayMinutes: 12,
  reasonCode: DelayReasonCode.AtcStartup,
  freeText: "Startup held for the departure slot.",
  status: DelayReportStatus.Pending,
  reportedBy: captain,
  decidedBy: null,
  rejectionReason: null,
  decidedAt: null,
  createdAt: new Date(Date.now() - 4 * MINUTE).toISOString(),
});
