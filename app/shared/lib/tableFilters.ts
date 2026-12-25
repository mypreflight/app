import type { ShouldRevalidateFunctionArgs } from "react-router";
import { foldForSearch } from "~/shared/lib/textFilter";

export type TableFilter<Row> = {
  params: string[];
  accepts: (row: Row, params: URLSearchParams) => boolean;
};

type SearchTerm = string | null | undefined;

export const TABLE_PARAMS = ["page", "order"];

export function textFilter<Row>(param: string, termsOf: (row: Row) => SearchTerm[]): TableFilter<Row> {
  return {
    params: [param],
    accepts: (row, params) => {
      const wanted = foldForSearch(params.get(param) ?? "");

      return termsOf(row).some((term) => foldForSearch(term ?? "").includes(wanted));
    },
  };
}

export function anyOfFilter<Row>(param: string, valuesOf: (row: Row) => string[]): TableFilter<Row> {
  return {
    params: [param],
    accepts: (row, params) => {
      const held = valuesOf(row);

      return params.getAll(param).some((value) => held.includes(value));
    },
  };
}

export function allOfFilter<Row>(param: string, valuesOf: (row: Row) => string[]): TableFilter<Row> {
  return {
    params: [param],
    accepts: (row, params) => {
      const held = valuesOf(row);

      return params.getAll(param).every((value) => held.includes(value));
    },
  };
}

function isActive<Row>(filter: TableFilter<Row>, params: URLSearchParams): boolean {
  return filter.params.some((param) => (params.get(param) ?? "") !== "");
}

export function countActiveFilters<Row>(filters: TableFilter<Row>[], params: URLSearchParams): number {
  return filters.filter((filter) => isActive(filter, params)).length;
}

export function matchingRows<Row>(rows: Row[], filters: TableFilter<Row>[], params: URLSearchParams): Row[] {
  const active = filters.filter((filter) => isActive(filter, params));

  return active.length === 0 ? rows : rows.filter((row) => active.every(({ accepts }) => accepts(row, params)));
}

export function paramsOf<Row>(filters: TableFilter<Row>[]): string[] {
  return [...TABLE_PARAMS, ...filters.flatMap(({ params }) => params)];
}

function withoutParams(url: URL, names: string[]): string {
  const params = new URLSearchParams(url.search);
  for (const name of names) params.delete(name);

  return params.toString();
}

export function revalidatesBeyond(names: string[]) {
  return ({ currentUrl, nextUrl, defaultShouldRevalidate }: ShouldRevalidateFunctionArgs): boolean => {
    const isOnlyTheTable =
      currentUrl.pathname === nextUrl.pathname &&
      currentUrl.search !== nextUrl.search &&
      withoutParams(currentUrl, names) === withoutParams(nextUrl, names);

    return isOnlyTheTable ? false : defaultShouldRevalidate;
  };
}
