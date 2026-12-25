import { useCallback, useMemo } from "react";
import { useTableParams } from "~/shared/hooks/useTableParams";
import { countActiveFilters, matchingRows, type TableFilter } from "~/shared/lib/tableFilters";
import { pageCount, pageOf } from "~/shared/lib/tablePages";

type FilteredRows<Row> = {
  params: URLSearchParams;
  rows: Row[];
  matching: number;
  page: number;
  activeFilterCount: number;
  valuesOf: (param: string) => string[];
  choose: (param: string, values: string[]) => void;
  setParams: (changes: Record<string, string[]>) => void;
  setPage: (page: number) => void;
  clearFilters: (kept?: Record<string, string[]>) => void;
};

export function useFilteredRows<Row>(all: Row[], filters: TableFilter<Row>[], pageSize: number): FilteredRows<Row> {
  const { params, page, setPage, setParams } = useTableParams();
  const matching = useMemo(() => matchingRows(all, filters, params), [all, filters, params]);
  const shownPage = Math.min(page, pageCount(matching.length, pageSize));

  const valuesOf = useCallback((param: string) => params.getAll(param).filter((value) => value !== ""), [params]);
  const choose = useCallback((param: string, values: string[]) => setParams({ [param]: values }), [setParams]);
  const clearFilters = useCallback(
    (kept: Record<string, string[]> = {}) =>
      setParams({
        ...Object.fromEntries(filters.flatMap(({ params: names }) => names.map((name) => [name, []]))),
        ...kept,
      }),
    [setParams, filters],
  );

  return {
    params,
    rows: pageOf(matching, shownPage, pageSize),
    matching: matching.length,
    page: shownPage,
    activeFilterCount: countActiveFilters(filters, params),
    valuesOf,
    choose,
    setParams,
    setPage,
    clearFilters,
  };
}
