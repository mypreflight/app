import React from "react";
import { twMerge } from "tailwind-merge";
import type { Climb } from "~/features/debrief/model/debrief.model";
import { figure } from "~/features/debrief/model/mapper/debriefFigures.mapper";
import { TINTED_FIGURE, TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

const FEET_PER_NM = 6076;
const RUN = 56;

type Props = {
  climb: Climb;
};

export function ClimbGradient({ climb }: Props) {
  const rise = Math.min(18, (climb.gradient / FEET_PER_NM) * RUN);

  return (
    <div className="flex shrink-0 items-center gap-2.5">
      <svg width={RUN + 2} height={20} aria-hidden={true}>
        <path d={`M1 19H${RUN + 1}V${19 - rise}Z`} className="fill-indigo-500/15 dark:fill-indigo-500/25" />
        <path d={`M1 19L${RUN + 1} ${19 - rise}`} strokeWidth={2} className="stroke-indigo-500" />
        <path d={`M1 19H${RUN + 1}`} className="stroke-gray-400 dark:stroke-gray-500" />
      </svg>
      <p className={twMerge(TINTED_MUTED, "truncate")}>
        <span className={twMerge(TINTED_FIGURE, "text-sm")}>{figure(climb.rate)}</span> fpm,{" "}
        <span className={twMerge(TINTED_FIGURE, "text-sm")}>{figure(climb.gradient)}</span> ft/NM up to{" "}
        {figure(climb.toHeight)} ft
      </p>
    </div>
  );
}
