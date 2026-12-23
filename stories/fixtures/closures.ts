import {
  type AirportClosures,
  ClosureExtent,
  ClosureFacility,
  type ClosureSource,
  ClosureSourceKind,
  type NotamClosure,
  type ReportedClosure,
  type ReportedClosures,
} from "~/features/airport/model/closure.model";

const RUNWAY_NAME = /^\d{2}[LCR]?$/;

export const NOTHING_CLOSED: ReportedClosures = { closures: [], unread: [], isMissingNotams: false };

/** From what the map calls it: "ATIS K" or "NOTAM A5501/26". */
export function source(name: string): ClosureSource {
  return name.startsWith("ATIS")
    ? { kind: ClosureSourceKind.Atis, id: name, name }
    : { kind: ClosureSourceKind.Notam, id: name.replace("NOTAM ", ""), name };
}

export function closure(name: string, saidBy: string, change: Partial<ReportedClosure> = {}): ReportedClosure {
  return {
    facility: RUNWAY_NAME.test(name) ? ClosureFacility.Runway : ClosureFacility.Taxiway,
    name,
    extent: ClosureExtent.Whole,
    from: null,
    to: null,
    isLimited: false,
    maxWingspan: null,
    source: source(saidBy),
    text: null,
    validTo: null,
    isEndEstimated: false,
    isCertain: true,
    schedule: null,
    ...change,
  };
}

export function between(from: string, to: string): Partial<ReportedClosure> {
  return { extent: ClosureExtent.Between, from, to };
}

export function closed(...closures: ReportedClosure[]): ReportedClosures {
  return { ...NOTHING_CLOSED, closures };
}

function notamClosure(name: string): NotamClosure {
  const { source: _, isCertain: __, ...said } = closure(name, "NOTAM A2841/26");
  return {
    ...said,
    notamId: "A2841/26",
    text: `RWY ${name} CLSD.`,
    isClosed: true,
    validFrom: "2026-07-07T10:00:00.000Z",
    validTo: "2099-12-31T23:59:00.000Z",
    isEndEstimated: false,
  };
}

export function notamClosures(checkedAt: string | null, ...names: string[]): AirportClosures {
  return { at: "2026-07-08T12:00:00.000Z", checkedAt, closures: names.map(notamClosure), unreadNotamIds: [] };
}
