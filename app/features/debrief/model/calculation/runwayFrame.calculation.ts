import type { FramePosition, RecordedMoment, RunwayFrame } from "~/features/debrief/model/debrief.model";
import type { PlotDomain } from "~/features/debrief/model/plot.model";
import { reciprocalDesignator, runwayBearing } from "~/features/runway/model/calculation/runwayPairs.calculation";
import { DEFAULT_RUNWAY_WIDTH_M, type Runway } from "~/features/runway/model/runway.model";
import {
  distanceInMetres,
  EARTH_RADIUS_METRES,
  initialBearing,
  pointAtDistance,
  toRadians,
} from "~/shared/lib/greatCircle";
import type { Coordinates } from "~/shared/models/coordinates";

const PAST_END_SHARE = 0.05;
const PAVEMENT_END_TOLERANCE_M = 30;
const MEASURED_TOLERANCE_M = 50;
const MATCH_HEADING_DEGREES = 30;
const MATCH_WIDTH_M = 60;
const MATCH_BEFORE_M = 600;
const MATCH_BEYOND_M = 300;

export function headingDifference(from: number, to: number): number {
  return ((((to - from) % 360) + 540) % 360) - 180;
}

export function placeInFrame(
  { origin, bearing }: Pick<RunwayFrame, "origin" | "bearing">,
  at: Coordinates,
): FramePosition {
  const north = toRadians(at.latitude - origin.latitude) * EARTH_RADIUS_METRES;
  const east =
    toRadians(headingDifference(origin.longitude, at.longitude)) *
    EARTH_RADIUS_METRES *
    Math.cos(toRadians((at.latitude + origin.latitude) / 2));
  const angle = toRadians(bearing);

  return {
    along: north * Math.cos(angle) + east * Math.sin(angle),
    right: east * Math.cos(angle) - north * Math.sin(angle),
  };
}

export function runwayFrame(runway: Runway, runways: Runway[]): RunwayFrame {
  const opposite = runways.find(({ designator }) => designator === reciprocalDesignator(runway.designator));
  const displaced = runway.displace ?? 0;
  const oppositeDisplaced = opposite?.displace ?? 0;
  const { latitude, longitude } = runway.coordinates;
  const between =
    opposite === undefined ? runway.length - displaced : distanceInMetres(runway.coordinates, opposite.coordinates);
  const bearing =
    opposite === undefined
      ? runwayBearing(runway)
      : initialBearing(latitude, longitude, opposite.coordinates.latitude, opposite.coordinates.longitude);
  const startsAtPavementEnd =
    opposite !== undefined &&
    displaced + oppositeDisplaced > 0 &&
    Math.abs(runway.length - between) < PAVEMENT_END_TOLERANCE_M;
  const [originLatitude, originLongitude] = startsAtPavementEnd
    ? pointAtDistance([latitude, longitude], bearing, displaced)
    : [latitude, longitude];
  const thresholdToThreshold = startsAtPavementEnd ? between - displaced - oppositeDisplaced : between;

  return {
    runway,
    opposite: opposite ?? null,
    origin: { latitude: originLatitude, longitude: originLongitude },
    bearing,
    width: runway.width ?? DEFAULT_RUNWAY_WIDTH_M,
    pavementStart: -displaced,
    pavementEnd: thresholdToThreshold + oppositeDisplaced,
    isMeasured: Math.abs(runway.length - thresholdToThreshold - displaced - oppositeDisplaced) <= MEASURED_TOLERANCE_M,
  };
}

export function matchRunwayFrame(runways: Runway[], moment: RecordedMoment): RunwayFrame {
  const matches = runways
    .map((runway) => {
      const frame = runwayFrame(runway, runways);

      return { frame, ...placeInFrame(frame, moment) };
    })
    .filter(
      ({ frame, along, right }) =>
        (moment.heading === null ||
          Math.abs(headingDifference(frame.bearing, moment.heading)) < MATCH_HEADING_DEGREES) &&
        Math.abs(right) < Math.max(MATCH_WIDTH_M, frame.width) &&
        along > frame.pavementStart - MATCH_BEFORE_M &&
        along < frame.pavementEnd + MATCH_BEYOND_M,
    )
    .sort((a, b) => Math.abs(a.right) - Math.abs(b.right));

  return (
    matches[0]?.frame ?? {
      runway: null,
      opposite: null,
      origin: { latitude: moment.latitude, longitude: moment.longitude },
      bearing: moment.heading ?? 0,
      width: DEFAULT_RUNWAY_WIDTH_M,
      pavementStart: 0,
      pavementEnd: 0,
      isMeasured: false,
    }
  );
}

export function runwayReach({ pavementStart, pavementEnd }: RunwayFrame, beforeShare = PAST_END_SHARE): PlotDomain {
  const length = pavementEnd - pavementStart;

  return [pavementStart - length * beforeShare, pavementEnd + length * PAST_END_SHARE];
}

export function coveringPavement(frame: RunwayFrame, positions: FramePosition[]): RunwayFrame {
  if (frame.runway === null) {
    return frame;
  }

  const onPavement = positions.filter(({ right }) => Math.abs(right) <= frame.width / 2).map(({ along }) => along);

  return {
    ...frame,
    pavementStart: Math.min(frame.pavementStart, ...onPavement),
    pavementEnd: Math.max(frame.pavementEnd, ...onPavement),
  };
}
