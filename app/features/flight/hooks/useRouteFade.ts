import { useEffect, useState } from "react";
import { HISTORY_LIST_FADE_IN_MS, HISTORY_LIST_FADE_OUT_MS } from "~/features/flight/model/flightHistory.model";
import type { RouteFade } from "~/features/flight/model/historyOverview.model";

// The map's sources load their new data off the main thread, so the routes swap a little after they fade out
const SWAP_SETTLE_MS = 60;

function sameIds(a: ReadonlySet<string>, b: ReadonlySet<string>): boolean {
  return a.size === b.size && [...a].every((id) => b.has(id));
}

// The flights drawn on the globe, following the ones shown in the list the way the list does: the routes fade out,
// change while they can't be seen and fade back in, so no route ever moves while it is visible
export function useRouteFade(ids: ReadonlySet<string>): RouteFade {
  const [wanted, setWanted] = useState(ids);
  const [fade, setFade] = useState<RouteFade>({ ids, phase: "shown" });

  if (!sameIds(ids, wanted)) {
    setWanted(ids);
    if (fade.phase !== "out") setFade({ ids: fade.ids, phase: "out" });
  }

  useEffect(() => {
    if (fade.phase === "out") {
      const timer = window.setTimeout(() => setFade({ ids: wanted, phase: "swapped" }), HISTORY_LIST_FADE_OUT_MS);
      return () => window.clearTimeout(timer);
    }

    if (fade.phase === "swapped") {
      const timer = window.setTimeout(() => setFade((current) => ({ ...current, phase: "in" })), SWAP_SETTLE_MS);
      return () => window.clearTimeout(timer);
    }

    if (fade.phase === "in") {
      const timer = window.setTimeout(
        () => setFade((current) => ({ ...current, phase: "shown" })),
        HISTORY_LIST_FADE_IN_MS,
      );
      return () => window.clearTimeout(timer);
    }
  }, [fade, wanted]);

  return fade;
}
