import { useEffect, useMemo, useState } from "react";
import type { ActivityIndex } from "~/features/stats/model/activityIndex.model";
import { createActivityIndex } from "~/features/stats/model/calculation/activityIndex.calculation";
import { addUtcDays, startOfUtcDay } from "~/features/stats/model/calculation/span.calculation";
import { toIsoDate } from "~/features/stats/model/mapper/span.mapper";
import type { ActivityDay } from "~/features/stats/model/stats.model";
import { useApi } from "~/shared/api/useApi";

export type RecentActivity = {
  loading: boolean;
  failed: boolean;
  activity: ActivityIndex;
  from: Date;
  today: Date;
};

export function useRecentActivity(days: number): RecentActivity {
  const { statsService } = useApi();
  const [activityDays, setActivityDays] = useState<ActivityDay[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  const today = useMemo(() => startOfUtcDay(new Date()), []);
  const from = useMemo(() => addUtcDays(today, -(days - 1)), [today, days]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    statsService
      .fetchActivity(toIsoDate(from), toIsoDate(today))
      .then((fetched) => {
        if (active) {
          setActivityDays(fetched);
          setFailed(false);
        }
      })
      .catch(() => {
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
  }, [statsService, from, today]);

  const activity = useMemo(() => createActivityIndex(activityDays), [activityDays]);

  return { loading, failed, activity, from, today };
}
