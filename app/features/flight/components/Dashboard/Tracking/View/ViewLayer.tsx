import { type ReactNode, useEffect, useRef, useState } from "react";
import { twMerge } from "tailwind-merge";
import { type Lift, ViewLeaving } from "~/features/flight/components/Dashboard/Tracking/View/viewLeaving";

const HANDOVER_MS = 350;

type Props = {
  /** Set while this view is on its way out over the next one. */
  leavingBy: Lift | null;
  onGone: () => void;
  children: ReactNode;
};

/** One view of the flight. At takeoff two stand over each other until the one behind has taken over. */
export function ViewLayer({ leavingBy, onGone, children }: Props) {
  const [isFading, setIsFading] = useState(false);
  const latestOnGone = useRef(onGone);
  const isLeaving = leavingBy !== null;

  useEffect(() => {
    latestOnGone.current = onGone;
  });

  useEffect(() => {
    if (leavingBy === null) return;

    let isCurrent = true;
    let timer = 0;
    void leavingBy.released.then(() => {
      if (!isCurrent) return;
      setIsFading(true);
      timer = window.setTimeout(() => latestOnGone.current(), HANDOVER_MS);
    });

    return () => {
      isCurrent = false;
      window.clearTimeout(timer);
    };
  }, [leavingBy]);

  return (
    <ViewLeaving.Provider value={leavingBy}>
      <div
        inert={isLeaving || undefined}
        data-leaving={isLeaving || undefined}
        style={{ transitionDuration: `${HANDOVER_MS}ms` }}
        className={twMerge("h-full transition-opacity", isLeaving && "absolute inset-0 z-10", isFading && "opacity-0")}
      >
        {children}
      </div>
    </ViewLeaving.Provider>
  );
}
