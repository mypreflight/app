import { Checkbox } from "flowbite-react";
import React, { useId } from "react";
import type { FilterOption } from "~/shared/ui/DataTable/dataTable.model";

type Props = {
  option: FilterOption;
  isSelected: boolean;
  onToggle: (value: string) => void;
};

export function FilterOptionRow({ option, isSelected, onToggle }: Props) {
  const id = useId();

  return (
    <label
      htmlFor={id}
      className="flex min-h-9 cursor-pointer items-center gap-3 rounded-lg px-2 py-1 transition-colors hover:bg-gray-50 pointer-coarse:min-h-11 dark:hover:bg-gray-800"
    >
      <Checkbox id={id} color="indigo" checked={isSelected} onChange={() => onToggle(option.value)} />
      {option.lead}
      <span className="min-w-0 flex-1">
        <span className={isSelected ? "block truncate font-semibold text-gray-900 dark:text-white" : "block truncate"}>
          {option.label}
        </span>
        {option.detail && (
          <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{option.detail}</span>
        )}
      </span>
    </label>
  );
}
