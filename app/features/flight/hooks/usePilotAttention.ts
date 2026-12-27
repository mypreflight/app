import { useEffect } from "react";
import { noteTouch } from "~/features/flight/components/Dashboard/Tracking/pilotAttention";

const TOUCHES = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
const LISTENER = { capture: true, passive: true };

export function usePilotAttention(): void {
  useEffect(() => {
    for (const type of TOUCHES) window.addEventListener(type, noteTouch, LISTENER);

    return () => {
      for (const type of TOUCHES) window.removeEventListener(type, noteTouch, LISTENER);
    };
  }, []);
}
