import React from "react";
import { COLUMN_HEADER, COLUMN_KEY } from "~/shared/ui/DataTable/columnHeaderLayout";

type Props = {
  label: string;
  isHidden?: boolean;
};

export function ColumnHeading({ label, isHidden = false }: Props) {
  return (
    <span className={COLUMN_HEADER}>
      <span className={isHidden ? "sr-only" : COLUMN_KEY}>{label}</span>
    </span>
  );
}
