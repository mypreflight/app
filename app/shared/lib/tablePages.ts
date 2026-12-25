export function pageCount(total: number, pageSize: number): number {
  return Math.max(1, Math.ceil(total / pageSize));
}

export function pageOf<Row>(rows: Row[], page: number, pageSize: number): Row[] {
  return rows.slice((page - 1) * pageSize, page * pageSize);
}

export function pageRangeLabel(page: number, pageSize: number, total: number): string {
  if (total === 0) return "None to show";

  const [first, last, all] = [(page - 1) * pageSize + 1, Math.min(total, page * pageSize), total].map((count) =>
    count.toLocaleString("en-US"),
  );

  return `${first}–${last} of ${all}`;
}
