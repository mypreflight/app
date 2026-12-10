import { useEffect, useState } from "react";
import { fetchLocalGroundFeed, readLoopbackPermission } from "~/features/flight/infra/localGroundFeed";
import {
  LOCAL_GROUND_FEED_BACKOFF_MS,
  LOCAL_GROUND_FEED_MAX_FAILURES,
  LOCAL_GROUND_FEED_POLL_MS,
  LOCAL_GROUND_FEED_TIMEOUT_MS,
  type LocalGroundFeed,
  LoopbackPermission,
} from "~/features/flight/model/localGroundFeed.model";
import { parseLocalGroundFeed } from "~/features/flight/model/mapper/localGroundFeed.mapper";

export function useLocalGroundFeed(port: number | null): LocalGroundFeed | null {
  const [feed, setFeed] = useState<LocalGroundFeed | null>(null);

  useEffect(() => {
    if (port === null) {
      return;
    }

    const stopped = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let failures = 0;
    let hasAnswered = false;

    const poll = async () => {
      const permission = await readLoopbackPermission();

      if (stopped.signal.aborted) {
        return;
      }

      if (permission === LoopbackPermission.Denied) {
        setFeed(null);
        return;
      }

      const signal =
        permission === LoopbackPermission.Prompt
          ? stopped.signal
          : AbortSignal.any([stopped.signal, AbortSignal.timeout(LOCAL_GROUND_FEED_TIMEOUT_MS)]);

      try {
        const parsed = parseLocalGroundFeed(await fetchLocalGroundFeed(port, signal));

        if (parsed === null) {
          throw new Error("The Transponder's live GSX feed answered in a shape this page doesn't read");
        }

        failures = 0;
        hasAnswered = true;
        setFeed(parsed);
      } catch {
        if (stopped.signal.aborted) {
          return;
        }

        failures += 1;
        setFeed(null);

        if (failures >= LOCAL_GROUND_FEED_MAX_FAILURES && !hasAnswered) {
          return;
        }
      }

      if (!stopped.signal.aborted) {
        timer = setTimeout(
          poll,
          failures >= LOCAL_GROUND_FEED_MAX_FAILURES ? LOCAL_GROUND_FEED_BACKOFF_MS : LOCAL_GROUND_FEED_POLL_MS,
        );
      }
    };

    void poll();

    return () => {
      stopped.abort();
      clearTimeout(timer);
    };
  }, [port]);

  return port === null ? null : feed;
}
