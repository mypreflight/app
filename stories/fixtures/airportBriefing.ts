import type { Airport, AirportWeatherReport } from "~/features/airport";
import type { AirportWeather } from "~/features/airport/hooks/useAirportWeather";
import type { Gate } from "~/features/gate";
import { type Notam, NotamSource } from "~/features/notam";
import type { ParkingPosition } from "~/features/parking-position";
import type { Runway } from "~/features/runway";
import type { Terminal } from "~/features/terminal";
import type { ServiceStubs } from "../support/api";
import { settledAirport } from "./airports";
import { frankfurtWeather } from "./briefing";
import { notamClosures } from "./closures";
import { frankfurt } from "./frankfurt";
import layout from "./frankfurt-layout.json";

const HOUR_MS = 3_600_000;
const RECORDED_AT = Date.parse("2026-07-08T12:00:00Z");

export const frankfurtWithOutline: Airport = { ...frankfurt, shape: layout.outline };
export const frankfurtLayoutRunways = layout.runways as unknown as Runway[];
export const frankfurtLayoutTerminals = layout.terminals as unknown as Terminal[];
export const frankfurtLayoutStands = layout.parkingPositions as unknown as ParkingPosition[];
export const frankfurtLayoutGates = layout.gates as unknown as Gate[];

const pad = (value: number) => String(value).padStart(2, "0");

function shiftedDayHour(day: string, hour: string, shift: number): Date {
  return new Date(Date.UTC(2026, 6, Number(day), Number(hour)) + shift);
}

function shiftedContent(content: string, shift: number): string {
  return content
    .replace(/\b(\d{2})(\d{2})(\d{2})Z\b/g, (_, day, hour, minute) => {
      const at = shiftedDayHour(day, hour, shift);
      return `${pad(at.getUTCDate())}${pad(at.getUTCHours())}${minute}Z`;
    })
    .replace(/\b(\d{2})(\d{2})\/(\d{2})(\d{2})\b/g, (_, fromDay, fromHour, untilDay, untilHour) => {
      const from = shiftedDayHour(fromDay, fromHour, shift);
      const until = shiftedDayHour(untilDay, untilHour, shift);
      return `${pad(from.getUTCDate())}${pad(from.getUTCHours())}/${pad(until.getUTCDate())}${pad(until.getUTCHours())}`;
    });
}

function shiftedTime(value: string | null, shift: number): string | null {
  return value === null ? null : new Date(Date.parse(value) + shift).toISOString();
}

export function recentReports(reports: AirportWeatherReport[], now = new Date()): AirportWeatherReport[] {
  const shift = Math.floor((now.getTime() - RECORDED_AT) / HOUR_MS) * HOUR_MS;

  return reports.map((report) => ({
    ...report,
    content: shiftedContent(report.content, shift),
    lastFetched: shiftedTime(report.lastFetched, shift) ?? report.lastFetched,
    publishedAt: shiftedTime(report.publishedAt, shift),
  }));
}

/** As if just published, with the times written in the reports left alone. */
export function justPublished(reports: AirportWeatherReport[], now = new Date()): AirportWeatherReport[] {
  return reports.map((report) => ({
    ...report,
    lastFetched: now.toISOString(),
    publishedAt: report.publishedAt === null ? null : now.toISOString(),
  }));
}

export const frankfurtRecentWeather: AirportWeather = { status: "ready", reports: recentReports(frankfurtWeather) };

export const frankfurtOldWeather: AirportWeather = { status: "ready", reports: frankfurtWeather };

export const frankfurtNotams: Notam[] = [
  {
    notamId: "A2841/26",
    dateCreated: "2026-07-07T09:12:00.000Z",
    dateEffective: "2026-07-07T10:00:00.000Z",
    dateExpire: "2099-12-31T23:59:00.000Z",
    dateModified: "2026-07-07T09:12:00.000Z",
    dateImported: "2026-07-08T06:00:00.000Z",
    html: "<b>RWY 07L/25R</b> <b>CLSD</b> DUE TO WIP.",
    text: "RWY 07L/25R CLSD DUE TO WIP.",
    raw: "A2841/26 NOTAMN\n Q) EDGG/QMRLC/IV/NBO/A/000/999/5002N00834E005\n A) EDDF B) 2607071000 C) 9912312359\n E) RWY 07L/25R CLSD DUE TO WIP.",
    nrc: "NOTAMN",
    qcode: "QMRLC",
    qcodeCategory: "Airport",
    qcodeSubject: "Runway",
    qcodeStatus: "Closed",
    source: NotamSource.SimBrief,
  },
];

export function airportBriefingApi(others: Airport[] = []): ServiceStubs {
  const airports = [frankfurtWithOutline, ...others].map(settledAirport);

  return {
    airportService: {
      fetchById: async (airportId: string) => {
        const airport = airports.find(({ id }) => id === airportId);
        return airport ?? Promise.reject(new Error(`No airport ${airportId} in this story.`));
      },
      bringWeatherUpToDate: async () => undefined,
      fetchWeather: async (airportId: string) =>
        airportId === frankfurt.id ? recentReports(frankfurtWeather) : ([] as AirportWeatherReport[]),
      fetchNotams: async (airportId: string) => (airportId === frankfurt.id ? frankfurtNotams : []),
      fetchClosures: async (airportId: string) =>
        airportId === frankfurt.id ? notamClosures(null, "07L", "25R") : notamClosures(null),
    },
    runwayService: {
      fetchAll: async (airportId: string) => (airportId === frankfurt.id ? frankfurtLayoutRunways : []),
    },
    terminalService: {
      fetchAll: async (airportId: string) => (airportId === frankfurt.id ? frankfurtLayoutTerminals : []),
    },
    parkingPositionService: {
      fetchAll: async (airportId: string) => (airportId === frankfurt.id ? frankfurtLayoutStands : []),
    },
    gateService: {
      fetchAll: async (airportId: string) => (airportId === frankfurt.id ? frankfurtLayoutGates : []),
    },
  };
}
