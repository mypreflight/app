import React, { type ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_FIGURE, TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  title: string;
  value: string;
  unit: string;
  caption: string;
  notes?: string[];
  children: ReactNode;
};

export function HeadlineCard({ title, value, unit, caption, notes = [], children }: Props) {
  return (
    <TintedCard title={title} className="@container">
      <p className="flex flex-col gap-1.5">
        <span className={twMerge(TINTED_FIGURE, "text-5xl/none")}>
          {value}
          <span className="ms-0.5 text-base font-normal text-gray-500 dark:text-gray-400">{unit}</span>
        </span>
        <span className={TINTED_MUTED}>{caption}</span>
      </p>
      <dl className="grid grid-cols-2 gap-3 @xl:grid-cols-3 @max-xl:*:last:col-span-2">{children}</dl>
      {notes.map((note) => (
        <p key={note} className={TINTED_MUTED}>
          {note}
        </p>
      ))}
    </TintedCard>
  );
}
