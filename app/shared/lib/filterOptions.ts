import { foldForSearch } from "~/shared/lib/textFilter";
import type { FilterOption } from "~/shared/ui/DataTable/dataTable.model";

const SHOWN_LIMIT = 40;

export type ShownOptions = {
  options: FilterOption[];
  hiddenCount: number;
};

function termsOf(option: FilterOption): string[] {
  return [option.label, option.shortLabel ?? "", option.detail ?? "", ...(option.keywords ?? [])].map(foldForSearch);
}

function rankOf(option: FilterOption, query: string): number {
  const terms = termsOf(option);

  if (terms.includes(query)) return 0;

  return terms.some((term) => term.startsWith(query)) ? 1 : 2;
}

export function toggled(values: string[], value: string): string[] {
  return values.includes(value) ? values.filter((held) => held !== value) : [...values, value];
}

export function shownOptions(options: FilterOption[], pinned: string[], search: string): ShownOptions {
  const query = foldForSearch(search);
  const matching =
    query === ""
      ? [
          ...options.filter(({ value }) => pinned.includes(value)),
          ...options.filter(({ value }) => !pinned.includes(value)),
        ]
      : options
          .filter((option) => termsOf(option).some((term) => term.includes(query)))
          .sort((left, right) => rankOf(left, query) - rankOf(right, query));

  return { options: matching.slice(0, SHOWN_LIMIT), hiddenCount: Math.max(0, matching.length - SHOWN_LIMIT) };
}

export function chosenLabel(options: FilterOption[], values: string[]): string | null {
  if (values.length === 0) return null;

  const first = options.find(({ value }) => value === values[0]);
  if (first === undefined) return `${values.length} chosen`;

  const label = first.shortLabel ?? first.label;

  return values.length === 1 ? label : `${label} +${values.length - 1}`;
}
