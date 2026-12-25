import React from "react";
import { chosenLabel, toggled } from "~/shared/lib/filterOptions";
import { ColumnFilter } from "~/shared/ui/DataTable/ColumnFilter";
import type { FilterOptionGroup } from "~/shared/ui/DataTable/dataTable.model";
import { FilterOptionRow } from "~/shared/ui/DataTable/FilterOptionRow";

type Props = {
  label: string;
  restingValue: string;
  groups: FilterOptionGroup[];
  values: string[];
  onChange: (values: string[]) => void;
};

function withGroupToggled(values: string[], group: FilterOptionGroup): string[] {
  const members = group.options.map(({ value }) => value);
  const others = values.filter((value) => !members.includes(value));

  return members.every((member) => values.includes(member)) ? others : [...others, ...members];
}

export function GroupedChoiceColumnFilter({ label, restingValue, groups, values, onChange }: Props) {
  return (
    <ColumnFilter
      label={label}
      restingValue={restingValue}
      value={chosenLabel(
        groups.flatMap(({ options }) => options),
        values,
      )}
      hint="Any of these"
      width={484}
      onClear={() => onChange([])}
    >
      <div className="-mx-1 grid min-h-0 grid-cols-1 gap-3 overflow-y-auto min-[420px]:grid-cols-2">
        {groups.map((group) => (
          <fieldset key={group.label} className="flex min-w-0 flex-col">
            <legend className="sr-only">{group.label}</legend>
            <button
              type="button"
              aria-pressed={group.options.every(({ value }) => values.includes(value))}
              onClick={() => onChange(withGroupToggled(values, group))}
              className="cursor-pointer rounded-lg px-2 py-1 text-left text-xs font-bold uppercase tracking-[0.08em] text-gray-500 transition-colors hover:bg-gray-50 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 pointer-coarse:min-h-11 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-indigo-300"
            >
              {group.label}
            </button>
            {group.options.map((option) => (
              <FilterOptionRow
                key={option.value}
                option={option}
                isSelected={values.includes(option.value)}
                onToggle={(value) => onChange(toggled(values, value))}
              />
            ))}
          </fieldset>
        ))}
      </div>
    </ColumnFilter>
  );
}
