import React, { useState } from "react";
import { chosenLabel, shownOptions, toggled } from "~/shared/lib/filterOptions";
import { ColumnFilter } from "~/shared/ui/DataTable/ColumnFilter";
import type { FilterOption } from "~/shared/ui/DataTable/dataTable.model";
import { FilterOptionRow } from "~/shared/ui/DataTable/FilterOptionRow";
import { FilterInput } from "~/shared/ui/Filter/FilterInput";

type Props = {
  label: string;
  restingValue: string;
  options: FilterOption[];
  values: string[];
  onChange: (values: string[]) => void;
  searchPlaceholder?: string;
  hint?: string;
  onSearch?: (search: string) => void;
  emptyMessage?: string;
};

type OptionListProps = Pick<
  Props,
  "options" | "values" | "onChange" | "searchPlaceholder" | "onSearch" | "emptyMessage"
>;

function OptionList({
  options,
  values,
  onChange,
  searchPlaceholder,
  onSearch,
  emptyMessage = "Nothing by that name.",
}: OptionListProps) {
  const [search, setSearch] = useState("");
  const [pinned] = useState(values);
  const { options: shown, hiddenCount } = shownOptions(options, pinned, search);

  const searchFor = (next: string) => {
    setSearch(next);
    onSearch?.(next);
  };

  return (
    <>
      {searchPlaceholder !== undefined && (
        <FilterInput className="shrink-0" placeholder={searchPlaceholder} value={search} onChange={searchFor} />
      )}
      <div className="-mx-1 flex max-h-88 min-h-0 flex-col gap-0.5 overflow-y-auto">
        {shown.map((option) => (
          <FilterOptionRow
            key={option.value}
            option={option}
            isSelected={values.includes(option.value)}
            onToggle={(value) => onChange(toggled(values, value))}
          />
        ))}
        {shown.length === 0 && <p className="px-2 py-3 text-gray-500 dark:text-gray-400">{emptyMessage}</p>}
        {hiddenCount > 0 && (
          <p className="px-2 py-2 text-xs text-gray-500 dark:text-gray-400">
            Type to find one of {hiddenCount.toLocaleString("en-US")} more.
          </p>
        )}
      </div>
    </>
  );
}

export function ChoiceColumnFilter({ label, restingValue, hint = "Any of these", ...list }: Props) {
  return (
    <ColumnFilter
      label={label}
      restingValue={restingValue}
      value={chosenLabel(list.options, list.values)}
      hint={hint}
      onClear={() => list.onChange([])}
    >
      <OptionList {...list} />
    </ColumnFilter>
  );
}
