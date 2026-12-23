import { drawnRunwayWidth } from "~/features/runway/model/calculation/runwayPairs.calculation";
import { LightingType, type Runway, SurfaceType } from "~/features/runway/model/runway.model";
import type { RunwayLamp, ThresholdMarking } from "~/features/runway/model/thresholdMarking.model";

export type MarkedRunway = Pick<
  Runway,
  "designator" | "width" | "length" | "displace" | "surfaceType" | "lightingType"
>;

type Ground = readonly [number, number];

const HALF_WIDTH = 32;
const FAR_END = 262;
const DISPLACED_START = -30;
const STROKE = 2.7;
const DIGIT_WIDTH = 10;
const DIGIT_GAP = 4;
const DIGITS: Ground = [88, 118];
const DIGITS_ALONE: Ground = [60, 90];
const LETTER: Ground = [56, 80];
const LETTER_WIDTH = 9;
const BAR_BAND: Ground = [2.8, 29];
const BAR_LENGTH: Ground = [4, 48];
const CENTRELINE = [128, 166, 204, 242];
const UNPAVED = new Set([SurfaceType.Grass, SurfaceType.Gravel]);

type Segment = "a" | "b" | "c" | "d" | "e" | "f" | "g";

const DIGIT_SEGMENTS: Record<string, Segment[]> = {
  "0": ["a", "b", "c", "d", "e", "f"],
  "2": ["a", "b", "g", "e", "d"],
  "3": ["a", "b", "g", "c", "d"],
  "4": ["f", "g", "b", "c"],
  "5": ["a", "f", "g", "c", "d"],
  "6": ["a", "f", "g", "e", "c", "d"],
  "7": ["a", "b", "c"],
  "8": ["a", "b", "c", "d", "e", "f", "g"],
  "9": ["a", "b", "c", "d", "f", "g"],
};

const LETTER_SEGMENTS: Record<string, Segment[]> = {
  L: ["f", "e", "d"],
  C: ["a", "f", "e", "d"],
  R: ["a", "f", "b", "g", "e"],
};

function project(u: number, v: number): Ground {
  const depth = 400 + v;
  return [48 + (u * 450) / depth, -176 + 115200 / depth];
}

function figure(value: number): string {
  return String(Number(value.toFixed(2)));
}

function shape(points: Ground[]): string {
  return `M${points.map(([u, v]) => project(u, v).map(figure).join(" ")).join("L")}Z`;
}

function quad(u0: number, u1: number, v0: number, v1: number): string {
  return shape([
    [u0, v0],
    [u1, v0],
    [u1, v1],
    [u0, v1],
  ]);
}

function mirrored(u0: number, u1: number, v0: number, v1: number): string {
  return quad(u0, u1, v0, v1) + quad(-u1, -u0, v0, v1);
}

function segmentQuad(segment: Segment, left: number, width: number, [bottom, top]: Ground): string {
  const right = left + width;
  const middle = (bottom + top) / 2;
  const boxes: Record<Segment, [number, number, number, number]> = {
    a: [left, right, top - STROKE, top],
    b: [right - STROKE, right, middle, top],
    c: [right - STROKE, right, bottom, middle],
    d: [left, right, bottom, bottom + STROKE],
    e: [left, left + STROKE, bottom, middle],
    f: [left, left + STROKE, middle, top],
    g: [left, right, middle - STROKE / 2, middle + STROKE / 2],
  };

  return quad(...boxes[segment]);
}

function glyph(character: string, left: number, width: number, rows: Ground): string {
  if (character === "1") {
    const centre = left + width / 2;
    return quad(centre - STROKE / 2, centre + STROKE / 2, rows[0], rows[1]);
  }

  const segments = DIGIT_SEGMENTS[character] ?? LETTER_SEGMENTS[character] ?? [];
  const drawn = segments.map((segment) => segmentQuad(segment, left, width, rows)).join("");

  if (character !== "R") {
    return drawn;
  }

  const middle = (rows[0] + rows[1]) / 2;
  const kneel = left + width * 0.42;
  const leg = shape([
    [kneel, middle],
    [kneel + STROKE * 1.2, middle],
    [left + width, rows[0]],
    [left + width - STROKE * 1.2, rows[0]],
  ]);

  return drawn + leg;
}

function designatorPaint(designator: string): string {
  const match = /^(\d{1,2})([LCR])?$/.exec(designator.trim().toUpperCase());

  if (match === null) {
    return "";
  }

  const [, number, letter] = match;
  const total = number.length * DIGIT_WIDTH + (number.length - 1) * DIGIT_GAP;
  const digits = [...number]
    .map((digit, index) =>
      glyph(
        digit,
        -total / 2 + index * (DIGIT_WIDTH + DIGIT_GAP),
        DIGIT_WIDTH,
        letter === undefined ? DIGITS_ALONE : DIGITS,
      ),
    )
    .join("");

  return letter === undefined ? digits : digits + glyph(letter, -LETTER_WIDTH / 2, LETTER_WIDTH, LETTER);
}

export function thresholdBarCount(width: number): number {
  if (width >= 60) {
    return 16;
  }

  if (width >= 45) {
    return 12;
  }

  if (width >= 30) {
    return 8;
  }

  return width >= 23 ? 6 : 4;
}

function thresholdBars(width: number): string {
  const perSide = thresholdBarCount(width) / 2;
  const band = BAR_BAND[1] - BAR_BAND[0];
  const stripe = Math.min(2.6, (0.55 * band) / perSide);
  const pitch = (band - stripe) / (perSide - 1);

  return Array.from({ length: perSide }, (_, index) => {
    const start = BAR_BAND[0] + index * pitch;
    return mirrored(start, start + stripe, BAR_LENGTH[0], BAR_LENGTH[1]);
  }).join("");
}

function lamp(u: number, v: number): RunwayLamp {
  const [x, y] = project(u, v);
  return { x: Number(x.toFixed(2)), y: Number(y.toFixed(2)), radius: Number(((1.25 * 400) / (400 + v)).toFixed(2)) };
}

export function thresholdMarking(runway: MarkedRunway): ThresholdMarking {
  const paved = !UNPAVED.has(runway.surfaceType);
  const lit = runway.lightingType !== LightingType.Unknown;
  const displaced = (runway.displace ?? 0) > 0;
  const start = displaced ? DISPLACED_START : 0;

  const paint = paved
    ? [
        mirrored(29.8, 31, start, FAR_END),
        thresholdBars(drawnRunwayWidth([runway])),
        designatorPaint(runway.designator),
        CENTRELINE.map((v) => quad(-0.7, 0.7, v, v + 18)).join(""),
        runway.length >= 800 ? mirrored(11, 17, 150, 190) : "",
        displaced
          ? quad(-30, 30, -1.6, 0) +
            quad(-0.7, 0.7, DISPLACED_START, -18) +
            shape([
              [-4, -16],
              [0, -10],
              [4, -16],
              [4, -13.4],
              [0, -7.4],
              [-4, -13.4],
            ])
          : "",
      ].join("")
    : "";

  const firstLamp = displaced ? DISPLACED_START + 3 : 3;

  return {
    paved,
    pavement: quad(-HALF_WIDTH, HALF_WIDTH, start, FAR_END),
    paint,
    edgeLamps: lit
      ? Array.from(
          { length: Math.floor((FAR_END - firstLamp) / 22) + 1 },
          (_, index) => firstLamp + index * 22,
        ).flatMap((v) => [lamp(-35.5, v), lamp(35.5, v)])
      : [],
    thresholdLamps: lit && !displaced ? Array.from({ length: 13 }, (_, index) => lamp(-30 + index * 5, -4.5)) : [],
  };
}
