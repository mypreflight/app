const GROUPED = /^\d{1,3}([,\s]\d{3})+$/;
const PLAIN = /^\d+$/;

/** Reads a count as it is typed or pasted from a source: 63100559, 63,100,559 or 63 100 559. */
export function parsePassengerCount(text: string): number | null {
  const count = text.trim();

  return GROUPED.test(count) || PLAIN.test(count) ? Number(count.replace(/[,\s]/g, "")) : null;
}

export function formatPassengerCount(count: number): string {
  return count.toLocaleString("en-US");
}
