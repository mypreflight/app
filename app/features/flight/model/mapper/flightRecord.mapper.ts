export function formatTonnes(value: number): string {
  return String(Number(value.toFixed(3)));
}

export function formatSignedTonnes(value: number): string {
  const rounded = Number(value.toFixed(3));

  if (rounded === 0) {
    return "0";
  }

  return rounded > 0 ? `+${rounded}` : `−${-rounded}`;
}

export function describeDeviation(minutes: number): string {
  if (minutes === 0) {
    return "On time";
  }

  return minutes > 0 ? `+${minutes} min late` : `${-minutes} min early`;
}
