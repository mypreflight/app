export enum StandAircraft {
  Turboprop = "turboprop",
  RegionalRearEngine = "regional-rear-engine",
  RegionalWingEngine = "regional-wing-engine",
  SingleAisle = "single-aisle",
  WideBody = "wide-body",
  Boeing747 = "boeing-747",
  AirbusA340 = "airbus-a340",
  AirbusA380 = "airbus-a380",
}

export type PlanPoint = readonly [number, number];

export type PlanBox = readonly [number, number, number, number];

export type Propeller = { x: number; y: number; radius: number };

export type AircraftPlan = {
  scale: number;
  highWing: boolean;
  tTail: boolean;
  fuselage: string;
  upperDeck: string | null;
  wings: string;
  tailplane: string;
  engines: string;
  intakes: string;
  intakeWidth: number;
  propellers: Propeller[];
  fin: string;
  windscreen: string;
  halfSpan: number;
  length: number;
  tipStation: number;
  frontDoor: PlanPoint;
  rearDoor: PlanPoint;
  stairsLength: number;
  bus: PlanBox;
  busForward: number;
  dispenser: PlanBox;
  hydrantPit: PlanPoint;
  tanker: PlanBox;
};

export const AIRCRAFT_PLANS: Record<StandAircraft, AircraftPlan> = {
  [StandAircraft.Turboprop]: {
    scale: 0.8,
    highWing: true,
    tTail: true,
    fuselage:
      "M0 0C0.8 0 1.29 1.28 1.29 3.2L1.29 20C1.29 22.88 0.77 24 0.23 27.2L-0.23 27.2C-0.77 24 -1.29 22.88 -1.29 20L-1.29 3.2C-1.29 1.28 -0.8 0 0 0Z",
    upperDeck: null,
    wings: "M-13.3 10.5L0 10.2L13.3 10.5L13.52 10.7L13.52 12.3L13.3 12.5L0 12.9L-13.3 12.5L-13.52 12.3L-13.52 10.7Z",
    tailplane: "M0 24.2L3.65 24.8L3.65 25.8L0 26ZM0 24.2L-3.65 24.8L-3.65 25.8L0 26Z",
    engines:
      "M3.45 8.72Q3.45 8.2 4.1 8.2Q4.75 8.2 4.75 8.72L4.75 14.5L4.05 15.2L4.15 15.2L3.45 14.5ZM-4.75 8.72Q-4.75 8.2 -4.1 8.2Q-3.45 8.2 -3.45 8.72L-3.45 14.5L-4.15 15.2L-4.05 15.2L-4.75 14.5Z",
    intakes: "M3.65 8.8L4.55 8.8M-4.55 8.8L-3.65 8.8",
    intakeWidth: 0.3,
    propellers: [{ x: 4.1, y: 7.95, radius: 1.96 }],
    fin: "M-0.18 21L0.18 21L0.18 26.6L-0.18 26.6Z",
    windscreen: "M-0.85 1.7Q0 1.15 0.85 1.7L0.75 2.2Q0 1.7 -0.75 2.2Z",
    halfSpan: 13.52,
    length: 27.2,
    tipStation: 12,
    frontDoor: [-1.29, 3.4],
    rearDoor: [-1.25, 21.5],
    stairsLength: 3.2,
    bus: [-8.4, -3, -5.7, 9.2],
    busForward: -10,
    dispenser: [6, 3.6, 7.8, 8.4],
    hydrantPit: [9.4, 8.4],
    tanker: [6, -2.4, 8.4, 9.2],
  },
  [StandAircraft.RegionalRearEngine]: {
    scale: 1,
    highWing: false,
    tTail: true,
    fuselage:
      "M0 0C0.84 0 1.35 1.44 1.35 3.6L1.35 26C1.35 30.08 0.81 33 0.24 36.2L-0.24 36.2C-0.81 33 -1.35 30.08 -1.35 26L-1.35 3.6C-1.35 1.44 -0.84 0 0 0Z",
    upperDeck: null,
    wings:
      "M1.3 15.5L12 20.9L12.4 21.2L12.3 22.4L4.5 20.6L1.3 20.8ZM-1.3 15.5L-12 20.9L-12.4 21.2L-12.3 22.4L-4.5 20.6L-1.3 20.8Z",
    tailplane: "M0.3 32.6L4.25 34.8L4.25 35.9L0.3 35.5ZM-0.3 32.6L-4.25 34.8L-4.25 35.9L-0.3 35.5Z",
    engines:
      "M1.88 25.62Q1.88 25 2.65 25Q3.42 25 3.42 25.62L3.42 29.7L2.72 30.4L2.58 30.4L1.88 29.7ZM-3.42 25.62Q-3.42 25 -2.65 25Q-1.88 25 -1.88 25.62L-1.88 29.7L-2.58 30.4L-2.72 30.4L-3.42 29.7Z",
    intakes: "M2.08 25.6L3.22 25.6M-3.22 25.6L-2.08 25.6",
    intakeWidth: 0.35,
    propellers: [],
    fin: "M-0.2 29.5L0.2 29.5L0.2 35.8L-0.2 35.8Z",
    windscreen: "M-0.9 1.9Q0 1.2 0.9 1.9L0.8 2.5Q0 1.9 -0.8 2.5Z",
    halfSpan: 12.4,
    length: 36.2,
    tipStation: 21,
    frontDoor: [-1.35, 3.8],
    rearDoor: [-1.35, 22.9],
    stairsLength: 4.4,
    bus: [-11.2, 1, -8.5, 13.2],
    busForward: -10,
    dispenser: [6.2, 8.6, 8.4, 14.2],
    hydrantPit: [9.8, 14],
    tanker: [6, 2.6, 8.6, 14.2],
  },
  [StandAircraft.RegionalWingEngine]: {
    scale: 0.9,
    highWing: false,
    tTail: false,
    fuselage:
      "M0 0C0.93 0 1.5 1.52 1.5 3.8L1.5 22.5C1.5 26.18 0.9 28.5 0.27 31.7L-0.27 31.7C-0.9 28.5 -1.5 26.18 -1.5 22.5L-1.5 3.8C-1.5 1.52 -0.93 0 0 0Z",
    upperDeck: null,
    wings:
      "M1.45 11L12.6 16L13 16.3L12.85 17.4L5 16.4L1.45 16.8ZM-1.45 11L-12.6 16L-13 16.3L-12.85 17.4L-5 16.4L-1.45 16.8Z",
    tailplane: "M0.9 27L4.75 29.6L4.75 30.6L0.9 30ZM-0.9 27L-4.75 29.6L-4.75 30.6L-0.9 30Z",
    engines:
      "M3.8 8.44Q3.8 7.8 4.6 7.8Q5.4 7.8 5.4 8.44L5.4 11.5L4.7 12.2L4.5 12.2L3.8 11.5ZM-5.4 8.44Q-5.4 7.8 -4.6 7.8Q-3.8 7.8 -3.8 8.44L-3.8 11.5L-4.5 12.2L-4.7 12.2L-5.4 11.5Z",
    intakes: "M4 8.4L5.2 8.4M-5.2 8.4L-4 8.4",
    intakeWidth: 0.35,
    propellers: [],
    fin: "M-0.2 25.5L0.2 25.5L0.2 31.6L-0.2 31.6Z",
    windscreen: "M-1 2Q0 1.3 1 2L0.9 2.6Q0 2 -0.9 2.6Z",
    halfSpan: 13,
    length: 31.7,
    tipStation: 16.5,
    frontDoor: [-1.5, 3.9],
    rearDoor: [-1.45, 25],
    stairsLength: 6.2,
    bus: [-12.6, 0.8, -9.9, 13],
    busForward: -10,
    dispenser: [7, 4.6, 9.2, 10.2],
    hydrantPit: [10.6, 10],
    tanker: [6.8, -0.6, 9.4, 11],
  },
  [StandAircraft.SingleAisle]: {
    scale: 1,
    highWing: false,
    tTail: false,
    fuselage:
      "M0 0C1.2 0 1.98 1.6 1.98 4.2L1.98 27.5C1.98 31 1.2 35.5 0.45 37.4L-0.45 37.4C-1.2 35.5 -1.98 31 -1.98 27.5L-1.98 4.2C-1.98 1.6 -1.2 0 0 0Z",
    upperDeck: null,
    wings:
      "M1.9 12.4L17.3 20.2L17.9 20.7L17.7 21.9L6.6 19.7L1.9 20ZM-1.9 12.4L-17.3 20.2L-17.9 20.7L-17.7 21.9L-6.6 19.7L-1.9 20Z",
    tailplane: "M1 31.4L6.2 35L6.2 36.3L1 35.6ZM-1 31.4L-6.2 35L-6.2 36.3L-1 35.6Z",
    engines:
      "M4.65 10.2Q4.65 9.3 5.75 9.3Q6.85 9.3 6.85 10.2L6.85 14L6.3 14.7L5.2 14.7L4.65 14ZM-4.65 10.2Q-4.65 9.3 -5.75 9.3Q-6.85 9.3 -6.85 10.2L-6.85 14L-6.3 14.7L-5.2 14.7L-4.65 14Z",
    intakes: "M4.8 9.9L6.7 9.9M-4.8 9.9L-6.7 9.9",
    intakeWidth: 0.4,
    propellers: [],
    fin: "M-0.22 29.6L0.22 29.6L0.22 37.2L-0.22 37.2Z",
    windscreen: "M-1.25 2.1Q0 1.35 1.25 2.1L1.1 2.7Q0 2.1 -1.1 2.7Z",
    halfSpan: 17.9,
    length: 37.4,
    tipStation: 21,
    frontDoor: [-1.98, 5.2],
    rearDoor: [-1.9, 29.8],
    stairsLength: 7.6,
    bus: [-15.4, 1.4, -12.7, 13.6],
    busForward: -10,
    dispenser: [9.6, 9.4, 11.8, 15],
    hydrantPit: [13.6, 14.4],
    tanker: [9.4, 3.6, 12, 15.2],
  },
  [StandAircraft.WideBody]: {
    scale: 1.57,
    highWing: false,
    tTail: false,
    fuselage:
      "M0 0C2 0 3.1 2.8 3.1 7L3.1 46C3.1 53 1.9 60.5 0.6 63.7L-0.6 63.7C-1.9 60.5 -3.1 53 -3.1 46L-3.1 7C-3.1 2.8 -2 0 0 0Z",
    upperDeck: null,
    wings:
      "M3 22.5L29.6 38.9L30.45 40L30.1 41.9L11.5 35.6L3 36.2ZM-3 22.5L-29.6 38.9L-30.45 40L-30.1 41.9L-11.5 35.6L-3 36.2Z",
    tailplane: "M1.6 53.5L10.75 59.6L10.75 61.3L1.6 59.6ZM-1.6 53.5L-10.75 59.6L-10.75 61.3L-1.6 59.6Z",
    engines:
      "M7.9 19Q7.9 17.6 9.6 17.6Q11.3 17.6 11.3 19L11.3 24L10.6 24.9L8.6 24.9L7.9 24ZM-7.9 19Q-7.9 17.6 -9.6 17.6Q-11.3 17.6 -11.3 19L-11.3 24L-10.6 24.9L-8.6 24.9L-7.9 24Z",
    intakes: "M8.1 18.4L11.1 18.4M-8.1 18.4L-11.1 18.4",
    intakeWidth: 0.6,
    propellers: [],
    fin: "M-0.35 50.5L0.35 50.5L0.35 63.6L-0.35 63.6Z",
    windscreen: "M-1.9 3Q0 1.9 1.9 3L1.7 3.8Q0 2.9 -1.7 3.8Z",
    halfSpan: 30.45,
    length: 63.7,
    tipStation: 40,
    frontDoor: [-3.1, 8.5],
    rearDoor: [-2.9, 50],
    stairsLength: 9.6,
    bus: [-17.4, 11, -14.7, 23.2],
    busForward: -12,
    dispenser: [14, 22, 16.2, 27.6],
    hydrantPit: [18.2, 27.2],
    tanker: [13.6, 12.6, 16.2, 24.2],
  },
  [StandAircraft.Boeing747]: {
    scale: 1.76,
    highWing: false,
    tTail: false,
    fuselage:
      "M0 0C2.02 0 3.25 3.2 3.25 8L3.25 52C3.25 59.48 1.95 67.5 0.58 70.7L-0.58 70.7C-1.95 67.5 -3.25 59.48 -3.25 52L-3.25 8C-3.25 3.2 -2.02 0 0 0Z",
    upperDeck:
      "M-2.3 4.6C-2.3 2.5 -1.3 1.7 0 1.7C1.3 1.7 2.3 2.5 2.3 4.6L2.3 22C2.3 25 1.2 27 0 27.5C-1.2 27 -2.3 25 -2.3 22Z",
    wings:
      "M3.2 24L31.6 45.8L32.2 46.6L32 49L12 40.5L3.2 41.2ZM-3.2 24L-31.6 45.8L-32.2 46.6L-32 49L-12 40.5L-3.2 41.2Z",
    tailplane: "M1.8 58.5L11.1 65.5L11.1 67.2L1.8 65ZM-1.8 58.5L-11.1 65.5L-11.1 67.2L-1.8 65Z",
    engines:
      "M10.7 27.12Q10.7 26 12.1 26Q13.5 26 13.5 27.12L13.5 31.8L12.8 32.5L11.4 32.5L10.7 31.8ZM-13.5 27.12Q-13.5 26 -12.1 26Q-10.7 26 -10.7 27.12L-10.7 31.8L-11.4 32.5L-12.8 32.5L-13.5 31.8ZM19.8 34.32Q19.8 33.2 21.2 33.2Q22.6 33.2 22.6 34.32L22.6 38.9L21.9 39.6L20.5 39.6L19.8 38.9ZM-22.6 34.32Q-22.6 33.2 -21.2 33.2Q-19.8 33.2 -19.8 34.32L-19.8 38.9L-20.5 39.6L-21.9 39.6L-22.6 38.9Z",
    intakes: "M10.9 26.6L13.3 26.6M-13.3 26.6L-10.9 26.6M20 33.8L22.4 33.8M-22.4 33.8L-20 33.8",
    intakeWidth: 0.6,
    propellers: [],
    fin: "M-0.4 56L0.4 56L0.4 70.6L-0.4 70.6Z",
    windscreen: "M-1.6 3.6Q0 2.6 1.6 3.6L1.45 4.3Q0 3.5 -1.45 4.3Z",
    halfSpan: 32.2,
    length: 70.7,
    tipStation: 47,
    frontDoor: [-3.25, 10.5],
    rearDoor: [-3.1, 55.5],
    stairsLength: 10.6,
    bus: [-18.6, 13, -15.9, 25.2],
    busForward: -12,
    dispenser: [15.5, 26, 17.7, 31.6],
    hydrantPit: [19.4, 31.4],
    tanker: [15.2, 14, 17.8, 25.6],
  },
  [StandAircraft.AirbusA340]: {
    scale: 1.6,
    highWing: false,
    tTail: false,
    fuselage:
      "M0 0C1.75 0 2.82 2.6 2.82 6.5L2.82 46C2.82 53.08 1.69 60.5 0.51 63.7L-0.51 63.7C-1.69 60.5 -2.82 53.08 -2.82 46L-2.82 6.5C-2.82 2.6 -1.75 0 0 0Z",
    upperDeck: null,
    wings:
      "M2.8 22L29.6 37.5L30.15 38.3L29.9 40.3L11 35.2L2.8 35.6ZM-2.8 22L-29.6 37.5L-30.15 38.3L-29.9 40.3L-11 35.2L-2.8 35.6Z",
    tailplane: "M1.5 53L9.7 58.3L9.7 60L1.5 59ZM-1.5 53L-9.7 58.3L-9.7 60L-1.5 59Z",
    engines:
      "M9.1 23.3Q9.1 22.5 10.1 22.5Q11.1 22.5 11.1 23.3L11.1 26.7L10.4 27.4L9.8 27.4L9.1 26.7ZM-11.1 23.3Q-11.1 22.5 -10.1 22.5Q-9.1 22.5 -9.1 23.3L-9.1 26.7L-9.8 27.4L-10.4 27.4L-11.1 26.7ZM18.6 28.8Q18.6 28 19.6 28Q20.6 28 20.6 28.8L20.6 32.2L19.9 32.9L19.3 32.9L18.6 32.2ZM-20.6 28.8Q-20.6 28 -19.6 28Q-18.6 28 -18.6 28.8L-18.6 32.2L-19.3 32.9L-19.9 32.9L-20.6 32.2Z",
    intakes: "M9.3 23.1L10.9 23.1M-10.9 23.1L-9.3 23.1M18.8 28.6L20.4 28.6M-20.4 28.6L-18.8 28.6",
    intakeWidth: 0.5,
    propellers: [],
    fin: "M-0.32 50L0.32 50L0.32 63.6L-0.32 63.6Z",
    windscreen: "M-1.7 2.8Q0 1.8 1.7 2.8L1.5 3.5Q0 2.7 -1.5 3.5Z",
    halfSpan: 30.15,
    length: 63.7,
    tipStation: 38,
    frontDoor: [-2.82, 8.2],
    rearDoor: [-2.7, 50],
    stairsLength: 9.6,
    bus: [-17, 8, -14.3, 20.2],
    busForward: -12,
    dispenser: [13.5, 21, 15.7, 26.6],
    hydrantPit: [17.4, 26.4],
    tanker: [13.2, 10, 15.8, 21.6],
  },
  [StandAircraft.AirbusA380]: {
    scale: 1.87,
    highWing: false,
    tTail: false,
    fuselage:
      "M0 0C2.21 0 3.57 3.4 3.57 8.5L3.57 54C3.57 61.48 2.14 69.5 0.64 72.7L-0.64 72.7C-2.14 69.5 -3.57 61.48 -3.57 54L-3.57 8.5C-3.57 3.4 -2.21 0 0 0Z",
    upperDeck: null,
    wings:
      "M3.5 23L39.4 46.8L39.9 47.6L39.6 51L14 42.2L3.5 41.5ZM-3.5 23L-39.4 46.8L-39.9 47.6L-39.6 51L-14 42.2L-3.5 41.5Z",
    tailplane: "M2 57.5L15.2 66.5L15.2 68.6L2 65.8ZM-2 57.5L-15.2 66.5L-15.2 68.6L-2 65.8Z",
    engines:
      "M13.9 27.8Q13.9 26.6 15.4 26.6Q16.9 26.6 16.9 27.8L16.9 33.1L16.2 33.8L14.6 33.8L13.9 33.1ZM-16.9 27.8Q-16.9 26.6 -15.4 26.6Q-13.9 26.6 -13.9 27.8L-13.9 33.1L-14.6 33.8L-16.2 33.8L-16.9 33.1ZM24.2 34.8Q24.2 33.6 25.7 33.6Q27.2 33.6 27.2 34.8L27.2 40.1L26.5 40.8L24.9 40.8L24.2 40.1ZM-27.2 34.8Q-27.2 33.6 -25.7 33.6Q-24.2 33.6 -24.2 34.8L-24.2 40.1L-24.9 40.8L-26.5 40.8L-27.2 40.1Z",
    intakes: "M14.1 27.2L16.7 27.2M-16.7 27.2L-14.1 27.2M24.4 34.2L27 34.2M-27 34.2L-24.4 34.2",
    intakeWidth: 0.6,
    propellers: [],
    fin: "M-0.45 55L0.45 55L0.45 72.4L-0.45 72.4Z",
    windscreen: "M-2.1 3.4Q0 2.2 2.1 3.4L1.9 4.2Q0 3.2 -1.9 4.2Z",
    halfSpan: 39.9,
    length: 72.7,
    tipStation: 48,
    frontDoor: [-3.57, 11],
    rearDoor: [-3.3, 56.5],
    stairsLength: 10.6,
    bus: [-20.4, 12, -17.7, 24.2],
    busForward: -12,
    dispenser: [19, 26, 21.2, 31.6],
    hydrantPit: [22.9, 31.4],
    tanker: [18.6, 13, 21.2, 24.6],
  },
};
