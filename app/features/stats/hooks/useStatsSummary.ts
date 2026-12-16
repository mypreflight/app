import { useEffect, useState } from "react";
import type { StatsSummary } from "~/features/stats/model/stats.model";
import { useApi } from "~/shared/api/useApi";

type Response = {
  summary: StatsSummary | null;
  loading: boolean;
  failed: boolean;
};

export function useStatsSummary(): Response {
  const { statsService } = useApi();
  const [summary, setSummary] = useState<StatsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);

    statsService
      .fetchSummary()
      .then((fetched) => {
        if (active) {
          setSummary(fetched);
          setFailed(false);
        }
      })
      .catch((error) => {
        console.error("Cannot fetch the stats summary", error);
        if (active) {
          setFailed(true);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [statsService]);

  return { summary, loading, failed };
}
