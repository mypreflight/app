import React from "react";
import { LuCheck } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { TimeCertaintyMark } from "~/features/flight/components/Dashboard/Tracking/TimeCertaintyMark";
import { type FlightServiceType, FlightStatus } from "~/features/flight/model/flight.model";
import {
  type LifecycleSpan,
  LifecycleStage,
  type LifecycleStep,
  type LifecycleValue,
} from "~/features/flight/model/lifecycle.model";
import { toHuman } from "~/i18n/translate";
import { useDateProgress } from "~/shared/hooks/useDateProgress";
import { formatDuration } from "~/shared/lib/time";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

const CRUISE_SHARE = 4;

export type LifecycleTrackTone = "plain" | "sky";

export type LifecycleTrackLabels = "wide" | "medium";

type TrackPalette = {
  label: string;
  currentLabel: string;
  reached: string;
  pending: string;
  done: string;
  upcoming: string;
  spanTrack: string;
};

const TRACK_PALETTES: Record<LifecycleTrackTone, TrackPalette> = {
  plain: {
    label: "text-gray-500 dark:text-gray-400",
    currentLabel: "text-indigo-600 dark:text-indigo-400",
    reached: "text-gray-900 dark:text-gray-100",
    pending: "text-gray-500 dark:text-gray-400",
    done: "bg-gray-400 dark:bg-gray-500",
    upcoming: "bg-gray-200 dark:bg-gray-700",
    spanTrack: "bg-indigo-100 dark:bg-indigo-500/25",
  },
  sky: {
    label: "text-indigo-900 dark:text-indigo-200",
    currentLabel: "text-indigo-800 dark:text-white",
    reached: "text-gray-900 dark:text-white",
    pending: "text-indigo-900 dark:text-indigo-200",
    done: "bg-indigo-900/45 dark:bg-indigo-200/60",
    upcoming: "bg-indigo-900/15 dark:bg-indigo-200/20",
    spanTrack: "bg-white/60 dark:bg-indigo-200/20",
  },
};

const LABELS_SHOWN: Record<LifecycleTrackLabels, string> = {
  wide: "@2xl:not-sr-only @2xl:flex",
  medium: "@md:not-sr-only @md:flex",
};

const LABEL_TEXT: Record<LifecycleTrackLabels, string> = {
  wide: "font-bold uppercase tracking-wide",
  medium: "font-semibold",
};

const TRACK_GAP: Record<LifecycleTrackLabels, string> = {
  wide: "gap-1.5",
  medium: "gap-2.5",
};

function stageLabel(stage: LifecycleStage, serviceType: FlightServiceType): string {
  const labels: Record<LifecycleStage, string> = {
    [LifecycleStage.CheckIn]: "Check-in",
    [LifecycleStage.Boarding]: toHuman.flight.status.short(FlightStatus.BoardingStarted, serviceType),
    [LifecycleStage.TaxiOut]: "Taxi out",
    [LifecycleStage.Cruise]: "Cruise",
    [LifecycleStage.TaxiIn]: "Taxi in",
    [LifecycleStage.Offboarding]: toHuman.flight.status.short(FlightStatus.OffboardingStarted, serviceType),
  };

  return labels[stage];
}

type StepValueProps = {
  value: LifecycleValue | null;
  reached: boolean;
  palette: TrackPalette;
};

function StepValue({ value, reached, palette }: StepValueProps) {
  if (value === null && reached) {
    return (
      <span className={twMerge("inline-flex items-center gap-1", palette.reached)}>
        <LuCheck className="size-3" aria-hidden={true} />
        <span className="sr-only">Done, time not recorded</span>
      </span>
    );
  }

  if (value === null) {
    return <span className={palette.pending}>—</span>;
  }

  return (
    <span
      className={twMerge(
        "inline-flex items-center gap-1 whitespace-nowrap tabular-nums",
        value.provenance === "actual" ? palette.reached : palette.pending,
      )}
    >
      {value.provenance !== "actual" && <TimeCertaintyMark certainty={value.provenance} />}
      {value.kind === "time" ? (
        <FormattedIcaoTime date={value.at} />
      ) : (
        <span className="font-mono">{formatDuration(value.minutes)}</span>
      )}
    </span>
  );
}

type SpanBarProps = {
  span: LifecycleSpan;
  label: string;
  palette: TrackPalette;
};

function SpanBar({ span, label, palette }: SpanBarProps) {
  const percent = Math.round(useDateProgress(span.from, span.to));

  return (
    <span
      role="progressbar"
      aria-label={`${label} progress`}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className={twMerge("block h-1.5 overflow-hidden rounded-full", palette.spanTrack)}
    >
      <span
        className="block h-full rounded-full bg-indigo-500 motion-safe:transition-[width] motion-safe:duration-500"
        style={{ width: `${percent}%` }}
      />
    </span>
  );
}

type StepBarProps = {
  step: LifecycleStep;
  label: string;
  palette: TrackPalette;
};

function StepBar({ step, label, palette }: StepBarProps) {
  if (step.progress === "current" && step.span !== null) {
    return <SpanBar span={step.span} label={label} palette={palette} />;
  }

  return (
    <span
      aria-hidden={true}
      className={twMerge(
        "block h-1.5 rounded-full",
        step.progress === "done" && palette.done,
        step.progress === "current" && "bg-indigo-500",
        step.progress === "upcoming" && palette.upcoming,
      )}
    />
  );
}

function trackColumns(steps: LifecycleStep[]): string {
  return steps
    .map(({ stage }) => `minmax(min-content, ${stage === LifecycleStage.Cruise ? CRUISE_SHARE : 1}fr)`)
    .join(" ");
}

type Props = {
  steps: LifecycleStep[];
  serviceType: FlightServiceType;
  tone?: LifecycleTrackTone;
  labels?: LifecycleTrackLabels;
  className?: string;
};

type StagePairProps = {
  step: LifecycleStep;
  label: string;
  labelClass: string;
  palette: TrackPalette;
};

function StagePair({ step, label, labelClass, palette }: StagePairProps) {
  return (
    <span className="inline-flex items-baseline gap-1.5">
      <span className={twMerge("font-semibold", labelClass)}>{label}</span>
      <StepValue value={step.value} reached={step.progress !== "upcoming"} palette={palette} />
    </span>
  );
}

type NarrowStagesProps = {
  steps: LifecycleStep[];
  serviceType: FlightServiceType;
  palette: TrackPalette;
};

function NarrowStages({ steps, serviceType, palette }: NarrowStagesProps) {
  const currentIndex = steps.findIndex((step) => step.progress === "current");

  if (currentIndex === -1) {
    return null;
  }

  const current = steps[currentIndex];
  const next = steps.at(currentIndex + 1);

  return (
    <p aria-hidden={true} className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs @md:hidden">
      <StagePair
        step={current}
        label={stageLabel(current.stage, serviceType)}
        labelClass={palette.currentLabel}
        palette={palette}
      />
      {next !== undefined && (
        <StagePair
          step={next}
          label={`Next: ${stageLabel(next.stage, serviceType)}`}
          labelClass={palette.label}
          palette={palette}
        />
      )}
    </p>
  );
}

export function LifecycleTrack({ steps, serviceType, tone = "plain", labels = "wide", className }: Props) {
  const palette = TRACK_PALETTES[tone];

  return (
    <>
      <ol
        aria-label="Flight lifecycle"
        className={twMerge("grid", TRACK_GAP[labels], className)}
        style={{ gridTemplateColumns: trackColumns(steps) }}
      >
        {steps.map((step) => {
          const current = step.progress === "current";
          const label = stageLabel(step.stage, serviceType);

          return (
            <li key={step.stage} aria-current={current ? "step" : undefined} className="flex min-w-0 flex-col gap-2">
              <StepBar step={step} label={label} palette={palette} />
              <span className={twMerge("sr-only flex-col gap-1", LABELS_SHOWN[labels])}>
                <span
                  className={twMerge(
                    "whitespace-nowrap text-xs",
                    LABEL_TEXT[labels],
                    current ? palette.currentLabel : palette.label,
                  )}
                >
                  {label}
                </span>
                <span className="text-xs">
                  <StepValue value={step.value} reached={step.progress !== "upcoming"} palette={palette} />
                </span>
              </span>
            </li>
          );
        })}
      </ol>
      {labels === "medium" && <NarrowStages steps={steps} serviceType={serviceType} palette={palette} />}
    </>
  );
}
