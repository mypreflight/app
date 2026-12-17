import { type RefObject, useEffect, useState } from "react";

const VISIBLE_SHARE = 0.35;

export function useFirstSight(ref: RefObject<HTMLElement | null>): boolean {
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const element = ref.current;

    if (seen || element === null) {
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          setSeen(true);
        }
      },
      { threshold: VISIBLE_SHARE },
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, [ref, seen]);

  return seen;
}
