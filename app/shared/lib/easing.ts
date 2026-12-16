export function clampUnit(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function smoothStep(value: number): number {
  const t = clampUnit(value);

  return t * t * (3 - 2 * t);
}

export function smootherStep(value: number): number {
  const t = clampUnit(value);

  return t * t * t * (t * (t * 6 - 15) + 10);
}

export function sineInOut(value: number): number {
  return (1 - Math.cos(Math.PI * clampUnit(value))) / 2;
}

export function cubicInOut(value: number): number {
  const t = clampUnit(value);

  return t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
}

export function backOut(value: number, overshoot = 1.15): number {
  const t = clampUnit(value) - 1;

  return 1 + (overshoot + 1) * t * t * t + overshoot * t * t;
}

export function lerp(from: number, to: number, fraction: number): number {
  return from + (to - from) * fraction;
}
