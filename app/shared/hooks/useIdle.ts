import { useEffect, useState } from "react";

const ACTIVITY_EVENTS = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
const LISTENER = { capture: true, passive: true };

export function useIdle(timeoutMs: number, enabled: boolean, isEngaged: () => boolean): boolean {
  const [isIdle, setIsIdle] = useState(false);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let timer = 0;
    let lastPointer = "";
    const arm = () => {
      timer = window.setTimeout(() => {
        if (isEngaged()) {
          arm();
        } else {
          setIsIdle(true);
        }
      }, timeoutMs);
    };
    const wake = () => {
      window.clearTimeout(timer);
      setIsIdle(false);
      arm();
    };
    const wakeOnMove = (event: PointerEvent) => {
      const pointer = `${event.screenX},${event.screenY}`;

      if (pointer !== lastPointer) {
        lastPointer = pointer;
        wake();
      }
    };

    arm();
    window.addEventListener("pointermove", wakeOnMove, LISTENER);

    for (const type of ACTIVITY_EVENTS) {
      window.addEventListener(type, wake, LISTENER);
    }

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("pointermove", wakeOnMove, LISTENER);

      for (const type of ACTIVITY_EVENTS) {
        window.removeEventListener(type, wake, LISTENER);
      }

      setIsIdle(false);
    };
  }, [timeoutMs, enabled, isEngaged]);

  return isIdle;
}
