import { useCallback, useMemo } from "react";
import { useSearchParams } from "react-router";

const PAGE_PARAM = "page";

export type TableParamChanges = Record<string, string[]>;

export type TableParams = {
  params: URLSearchParams;
  page: number;
  setPage: (page: number) => void;
  setParams: (changes: TableParamChanges) => void;
};

function pageIn(params: URLSearchParams): number {
  const page = Number(params.get(PAGE_PARAM) ?? "1");

  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function useTableParams(): TableParams {
  const [params, setSearchParams] = useSearchParams();

  const setPage = useCallback(
    (page: number) => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        next.delete(PAGE_PARAM);
        if (page > 1) next.set(PAGE_PARAM, String(page));

        return next;
      });
    },
    [setSearchParams],
  );

  const setParams = useCallback(
    (changes: TableParamChanges) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          next.delete(PAGE_PARAM);

          for (const [name, values] of Object.entries(changes)) {
            next.delete(name);
            for (const value of values) next.append(name, value);
          }

          return next;
        },
        { replace: true, preventScrollReset: true },
      );
    },
    [setSearchParams],
  );

  return useMemo(() => ({ params, page: pageIn(params), setPage, setParams }), [params, setPage, setParams]);
}
