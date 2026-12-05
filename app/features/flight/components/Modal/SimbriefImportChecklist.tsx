import React, { useEffect, useRef } from "react";
import { FaCheck, FaXmark } from "react-icons/fa6";
import { twMerge } from "tailwind-merge";
import type { SimbriefImportProgress } from "~/features/flight/hooks/useSimbriefImportProgress";
import type { SimbriefImportStep } from "~/features/flight/model/simbriefImportSteps.model";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import { IconSwap } from "~/shared/ui/Display/IconSwap";

type StartedProgress = Exclude<SimbriefImportProgress, { phase: "idle" }>;

type Props = {
  steps: SimbriefImportStep[];
  progress: StartedProgress;
  className?: string;
};

type StepState = "pending" | "active" | "done" | "failed";

const stateText: Record<StepState, string> = {
  pending: "waiting",
  active: "in progress",
  done: "done",
  failed: "failed",
};

const labelTone: Record<StepState, string> = {
  pending: "text-gray-500 dark:text-gray-400",
  active: "font-medium text-gray-900 dark:text-white",
  done: "text-gray-700 dark:text-gray-300",
  failed: "font-medium text-red-700 dark:text-red-400",
};

function stepState(index: number, progress: StartedProgress): StepState {
  if (progress.phase === "complete" || index < progress.at) {
    return "done";
  }

  if (index > progress.at) {
    return "pending";
  }

  return progress.phase === "failed" ? "failed" : "active";
}

function stepMarks(state: StepState): Record<StepState, React.ReactNode> {
  return {
    pending: <span className="size-3.5 rounded-full border-2 border-gray-300 dark:border-gray-700" />,
    active: (
      <span
        className={twMerge(
          "size-4 rounded-full border-2 border-indigo-100 border-t-indigo-500 dark:border-indigo-950 dark:border-t-indigo-400",
          state === "active" && "animate-spin motion-reduce:animate-none",
        )}
      />
    ),
    done: (
      <span className="grid size-5 place-items-center rounded-full bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400">
        <FaCheck className="size-2.5" />
      </span>
    ),
    failed: (
      <span className="grid size-5 place-items-center rounded-full bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-400">
        <FaXmark className="size-3" />
      </span>
    ),
  };
}

function announcement(steps: SimbriefImportStep[], progress: StartedProgress): string {
  if (progress.phase === "complete") {
    return "Flight plan imported.";
  }

  if (progress.phase === "running") {
    return `${steps[progress.at]?.label ?? ""}…`;
  }

  return "";
}

export function SimbriefImportChecklist({ steps, progress, className }: Props) {
  const currentStep = useRef<HTMLLIElement>(null);
  const currentAt = progress.phase === "complete" ? null : progress.at;

  useEffect(() => {
    if (currentAt !== null) {
      currentStep.current?.scrollIntoView({ block: "nearest", behavior: prefersReducedMotion() ? "auto" : "smooth" });
    }
  }, [currentAt]);

  return (
    <div
      className={twMerge(
        "animate-in fade-in slide-in-from-bottom-1 duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:animate-none",
        className,
      )}
    >
      <p role="status" className="sr-only">
        {announcement(steps, progress)}
      </p>
      <ol aria-label="Import progress" className="flex flex-col gap-1">
        {steps.map((step, index) => {
          const state = stepState(index, progress);

          return (
            <li
              key={step.stage}
              ref={index === currentAt ? currentStep : undefined}
              aria-current={state === "active" ? "step" : undefined}
              className="flex min-h-7 items-center gap-3"
            >
              <span className="flex size-5 shrink-0 items-center justify-center">
                <IconSwap current={state} icons={stepMarks(state)} />
              </span>
              <span
                className={twMerge(
                  "min-w-0 text-sm transition-colors duration-150 motion-reduce:transition-none",
                  labelTone[state],
                )}
              >
                {step.label}
                <span className="sr-only">, {stateText[state]}</span>
              </span>
              {step.detail !== null && (
                <span className="ms-auto shrink-0 font-mono text-xs tabular-nums text-gray-500 dark:text-gray-400">
                  {step.detail}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
