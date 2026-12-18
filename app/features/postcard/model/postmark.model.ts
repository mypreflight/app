export type PostmarkSlot = {
  x: number;
  y: number;
};

export type LandingPostmark = {
  key: string;
  airport: string;
  landedAt: string;
  x: number;
  y: number;
  angle: number;
  ink: number;
};

export const LANDING_POSTMARK_SLOTS: PostmarkSlot[] = [
  { x: 67, y: 48 },
  { x: 84, y: 59 },
  { x: 66, y: 66 },
  { x: 85, y: 79 },
  { x: 85, y: 46 },
  { x: 69, y: 82 },
  { x: 76, y: 63 },
];

export const LANDING_POSTMARK_JITTER = 2.5;

export const LANDING_POSTMARK_ANGLES = { from: -32, to: 18 };

export const LANDING_POSTMARK_INK = { latest: 0.86, fadePerLanding: 0.06, faintest: 0.5, wobble: 0.03 };
