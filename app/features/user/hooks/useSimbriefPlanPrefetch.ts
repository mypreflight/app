import { useCallback, useRef } from "react";
import type { SimbriefAccount } from "~/features/user/model/user.model";
import { useApi } from "~/shared/api/useApi";

const FRESH_FOR_MS = 10_000;

type Prefetch = {
  simbriefUserId: string;
  startedAt: number;
  account: Promise<SimbriefAccount>;
};

function isFresh(prefetch: Prefetch | null, simbriefUserId: string | null): prefetch is Prefetch {
  return (
    prefetch !== null && prefetch.simbriefUserId === simbriefUserId && Date.now() - prefetch.startedAt < FRESH_FOR_MS
  );
}

export function useSimbriefPlanPrefetch(simbriefUserId: string | null) {
  const { userService } = useApi();
  const prefetched = useRef<Prefetch | null>(null);

  const prefetch = useCallback(() => {
    if (simbriefUserId === null || isFresh(prefetched.current, simbriefUserId)) {
      return;
    }

    const started: Prefetch = {
      simbriefUserId,
      startedAt: Date.now(),
      account: userService.verifySimbriefUser(simbriefUserId),
    };

    prefetched.current = started;
    started.account.catch(() => {
      if (prefetched.current === started) {
        prefetched.current = null;
      }
    });
  }, [userService, simbriefUserId]);

  const take = useCallback((): Promise<SimbriefAccount> | null => {
    const taken = prefetched.current;
    prefetched.current = null;

    return isFresh(taken, simbriefUserId) ? taken.account : null;
  }, [simbriefUserId]);

  return { prefetch, take };
}
