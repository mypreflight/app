import type { ReactNode } from "react";

export type DataTableColumn<Row> = {
  key: string;
  header: ReactNode;
  weight: number;
  isWideOnly?: boolean;
  isFilter?: boolean;
  cell: (row: Row) => ReactNode;
};

export type RowGroup = {
  key: string;
  label: ReactNode;
};

export type Noun = {
  one: string;
  many: string;
};

export type DayRange = {
  from: string | null;
  to: string | null;
};

export type FilterOption = {
  value: string;
  label: string;
  shortLabel?: string;
  detail?: string;
  keywords?: string[];
  lead?: ReactNode;
};

export type FilterOptionGroup = {
  label: string;
  options: FilterOption[];
};

export type StatusTone = "gray" | "indigo" | "sky" | "green" | "amber" | "red" | "hollow";

export type ListOrder = "newest" | "oldest";
