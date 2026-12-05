const RANGE_SEPARATOR = "–";

const INCHES = /(\d+(?:\.\d+)?)\s*["”]/g;

const CENTIMETRES_PER_INCH = 2.54;

export function formatRowSpan(rows: number[]): string {
  const spans: string[] = [];
  let start: number | null = null;
  let previous = 0;

  for (const row of rows) {
    if (start === null) {
      start = row;
    } else if (row !== previous + 1) {
      spans.push(start === previous ? String(start) : `${start}${RANGE_SEPARATOR}${previous}`);
      start = row;
    }
    previous = row;
  }

  if (start !== null) {
    spans.push(start === previous ? String(start) : `${start}${RANGE_SEPARATOR}${previous}`);
  }

  return spans.join(", ");
}

export function centimetresOf(measure: string | null): string | null {
  if (measure === null) {
    return null;
  }

  const inches = [...measure.matchAll(INCHES)].map((match) => Math.round(Number(match[1]) * CENTIMETRES_PER_INCH));
  if (inches.length === 0) {
    return null;
  }

  const least = Math.min(...inches);
  const most = Math.max(...inches);
  return least === most ? `~${least}cm` : `~${least}${RANGE_SEPARATOR}${most}cm`;
}
