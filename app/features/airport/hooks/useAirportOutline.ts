import { type RefObject, useEffect, useRef, useState } from "react";
import { useApi } from "~/shared/api/useApi";
import type { Coordinates } from "~/shared/models/coordinates";

// Long enough that a row scrolled past, or an option shown between two keystrokes, asks for nothing.
const SETTLE_MS = 200;

type ReadOutline = {
  airportId: string;
  shape: Coordinates[] | null;
};

export type AirportOutline = {
  ref: RefObject<HTMLSpanElement | null>;
  /** Undefined until it has been read, null for an airport without one. */
  shape: Coordinates[] | null | undefined;
};

/**
 * The outline of an airport the page holds only a light record of, read once the element given the ref has settled on
 * screen. The lists hold every airport without its outline, because outlines are nearly all of what they would weigh.
 */
export function useAirportOutline(airportId: string): AirportOutline {
  const { airportService } = useApi();
  const ref = useRef<HTMLSpanElement>(null);
  const [read, setRead] = useState<ReadOutline | null>(null);
  const isRead = read?.airportId === airportId;

  useEffect(() => {
    const element = ref.current;
    if (isRead || element === null) {
      return;
    }

    let active = true;
    let timer = 0;

    const observer = new IntersectionObserver((entries) => {
      window.clearTimeout(timer);
      if (!entries[entries.length - 1].isIntersecting) {
        return;
      }

      timer = window.setTimeout(() => {
        observer.disconnect();
        airportService
          .fetchOutline(airportId)
          .catch(() => null)
          .then((shape) => {
            if (active) setRead({ airportId, shape });
          });
      }, SETTLE_MS);
    });
    observer.observe(element);

    return () => {
      active = false;
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [airportId, airportService, isRead]);

  return { ref, shape: isRead ? read.shape : undefined };
}
