import { useEffect, useState } from "react";
import { loadFirNames } from "~/features/airspace/infra/firData";
import type { FirNames } from "~/features/airspace/model/firNames.model";

export function useFirName(code: string | null): string | null {
  const [names, setNames] = useState<FirNames | null>(null);

  useEffect(() => {
    let cancelled = false;

    loadFirNames().then((loaded) => {
      if (!cancelled) {
        setNames(loaded);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return code === null ? null : (names?.[code] ?? null);
}
