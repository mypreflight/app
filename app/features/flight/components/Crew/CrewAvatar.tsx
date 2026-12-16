import React from "react";
import { twMerge } from "tailwind-merge";
import { crewInitials } from "~/features/flight/model/calculation/crewRoster.calculation";

export type CrewAvatarSize = "sm" | "md" | "lg";

export type CrewAvatarTone = "flight-deck" | "cabin";

const SIZES: Record<CrewAvatarSize, string> = {
  sm: "size-7 text-xs",
  md: "size-10 text-sm",
  lg: "size-14 text-lg",
};

const TONES: Record<CrewAvatarTone, string> = {
  "flight-deck": "bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-100",
  cabin: "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-100",
};

type Props = {
  name: string;
  size: CrewAvatarSize;
  tone: CrewAvatarTone;
  className?: string;
};

export function CrewAvatar({ name, size, tone, className }: Props) {
  return (
    <span
      aria-hidden={true}
      className={twMerge(
        "inline-flex shrink-0 select-none items-center justify-center rounded-full font-bold",
        SIZES[size],
        TONES[tone],
        className,
      )}
    >
      {crewInitials(name)}
    </span>
  );
}

type EmptyCrewAvatarProps = {
  size: CrewAvatarSize;
  className?: string;
};

export function EmptyCrewAvatar({ size, className }: EmptyCrewAvatarProps) {
  return (
    <span
      aria-hidden={true}
      className={twMerge(
        "inline-flex shrink-0 rounded-full border border-dashed border-gray-300 dark:border-gray-600",
        SIZES[size],
        className,
      )}
    />
  );
}
