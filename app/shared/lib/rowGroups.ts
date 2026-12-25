import type { RowGroup } from "~/shared/ui/DataTable/dataTable.model";

export type GroupedRows<Row> = {
  key: string;
  group: RowGroup | null;
  rows: Row[];
};

export function groupRows<Row>(rows: Row[], groupOf: ((row: Row) => RowGroup) | null): GroupedRows<Row>[] {
  if (groupOf === null) return [{ key: "all", group: null, rows }];

  const grouped: GroupedRows<Row>[] = [];
  for (const row of rows) {
    const group = groupOf(row);
    const last = grouped.at(-1);
    if (last?.key === group.key) last.rows.push(row);
    else grouped.push({ key: group.key, group, rows: [row] });
  }

  return grouped;
}
