import { useCallback, useEffect, useRef, useState } from "react";
import type { SimbriefImportStep } from "~/features/flight/model/simbriefImportSteps.model";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";

export type SimbriefImportProgress =
  | { phase: "idle" }
  | { phase: "running"; at: number; finishing: boolean }
  | { phase: "complete" }
  | { phase: "failed"; at: number };

const FINISHING_PACE_MS = 70;
const COMPLETE_HOLD_MS = 450;

export function useSimbriefImportProgress(steps: SimbriefImportStep[]) {
  const [progress, setProgress] = useState<SimbriefImportProgress>({ phase: "idle" });
  const settle = useRef<(() => void) | null>(null);
  const lastIndex = steps.length - 1;

  useEffect(
    () => () => {
      settle.current?.();
      settle.current = null;
    },
    [],
  );

  useEffect(() => {
    if (progress.phase === "complete") {
      const hold = window.setTimeout(() => {
        settle.current?.();
        settle.current = null;
      }, COMPLETE_HOLD_MS);

      return () => window.clearTimeout(hold);
    }

    if (progress.phase !== "running") {
      return;
    }

    const pace = progress.finishing ? FINISHING_PACE_MS : (steps[progress.at]?.paceMs ?? null);

    if (pace === null) {
      return;
    }

    const advance = window.setTimeout(() => {
      setProgress((current) => {
        if (current.phase !== "running") {
          return current;
        }

        if (current.at < lastIndex) {
          return { ...current, at: current.at + 1 };
        }

        return current.finishing ? { phase: "complete" } : current;
      });
    }, pace);

    return () => window.clearTimeout(advance);
  }, [progress, steps, lastIndex]);

  const start = useCallback(() => {
    settle.current = null;
    setProgress({ phase: "running", at: 0, finishing: false });
  }, []);

  const finish = useCallback(
    () =>
      new Promise<void>((resolve) => {
        settle.current = resolve;
        setProgress((current) =>
          current.phase === "running" && !prefersReducedMotion()
            ? { ...current, finishing: true }
            : { phase: "complete" },
        );
      }),
    [],
  );

  const fail = useCallback((at: number) => {
    settle.current = null;
    setProgress({ phase: "failed", at });
  }, []);

  const reset = useCallback(() => {
    settle.current = null;
    setProgress({ phase: "idle" });
  }, []);

  return { progress, start, finish, fail, reset };
}
