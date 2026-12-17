import type React from "react";
import { twMerge } from "tailwind-merge";

export const HERO_FIGURE = "font-mono font-bold tabular-nums text-gray-900 dark:text-white";

export const ON_SKY_MUTED = "text-indigo-900 dark:text-indigo-200";

type Props = {
  label: React.ReactNode;
  children: React.ReactNode;
};

export function HeroFigure({ label, children }: Props) {
  return (
    <div className="flex flex-col-reverse justify-end gap-1 border-s border-indigo-900/15 px-5 first:border-s-0 first:ps-0 dark:border-indigo-200/20">
      <dt className={twMerge("whitespace-nowrap text-xs", ON_SKY_MUTED)}>{label}</dt>
      <dd className={twMerge(HERO_FIGURE, "whitespace-nowrap text-2xl leading-8")}>{children}</dd>
    </div>
  );
}
