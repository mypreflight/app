import { Button } from "flowbite-react";
import React from "react";
import { LuArrowUpDown } from "react-icons/lu";
import type { ListOrder } from "~/shared/ui/DataTable/dataTable.model";

const LABELS: Record<ListOrder, string> = { newest: "Newest first", oldest: "Oldest first" };

type Props = {
  order: ListOrder;
  onChange: (order: ListOrder) => void;
};

export function OrderButton({ order, onChange }: Props) {
  return (
    <Button color="light" size="xs" onClick={() => onChange(order === "newest" ? "oldest" : "newest")}>
      {LABELS[order]}
      <LuArrowUpDown className="ms-1.5 size-3.5" aria-hidden={true} />
    </Button>
  );
}
