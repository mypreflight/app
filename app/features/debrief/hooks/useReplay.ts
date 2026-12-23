import { useCallback, useEffect, useState } from "react";

type Span = {
  from: number;
  to: number;
  start: number;
};

export type Replay = {
  at: number;
  isPlaying: boolean;
  toggle: () => void;
  moveTo: (at: number) => void;
};

export function useReplay({ from, to, start }: Span): Replay {
  const [at, setAt] = useState(start);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    let frame = 0;
    let previous: number | null = null;

    const advance = (now: number) => {
      const elapsed = previous === null ? 0 : now - previous;
      previous = now;
      setAt((current) => Math.min(to, current + elapsed));
      frame = requestAnimationFrame(advance);
    };

    frame = requestAnimationFrame(advance);

    return () => cancelAnimationFrame(frame);
  }, [isPlaying, to]);

  if (isPlaying && at >= to) {
    setIsPlaying(false);
  }

  const toggle = useCallback(() => {
    setAt((current) => (isPlaying || (current > from && current < to && current !== start) ? current : from));
    setIsPlaying(!isPlaying);
  }, [isPlaying, from, to, start]);

  const moveTo = useCallback((next: number) => {
    setIsPlaying(false);
    setAt(next);
  }, []);

  return { at, isPlaying, toggle, moveTo };
}
