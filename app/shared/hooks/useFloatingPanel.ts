import { type RefObject, useLayoutEffect, useRef, useState } from "react";
import { foldPanel, growPanel, type PanelMotion, takeOrigin } from "~/shared/lib/modalEntrance";

export function useFloatingPanel(isOpen: boolean, panelRef: RefObject<HTMLElement | null>) {
  const [isRendered, setIsRendered] = useState(isOpen);
  const motion = useRef<PanelMotion>({ origin: null, opening: [] });

  if (isOpen && !isRendered) {
    setIsRendered(true);
  }

  useLayoutEffect(() => {
    const panel = panelRef.current;

    if (!isRendered) {
      return;
    }

    if (panel === null) {
      if (!isOpen) {
        setIsRendered(false);
      }
      return;
    }

    if (isOpen) {
      const origin = takeOrigin();
      motion.current = { origin, opening: growPanel(panel, origin) };
      return;
    }

    let current = true;
    foldPanel(panel, motion.current).then(() => {
      if (current) {
        setIsRendered(false);
      }
    });

    return () => {
      current = false;
    };
  }, [isOpen, isRendered, panelRef]);

  return { isRendered, panelProps: { "data-closing": isOpen ? undefined : "" } };
}
