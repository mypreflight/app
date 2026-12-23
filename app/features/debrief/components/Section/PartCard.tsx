import React, { type ReactNode } from "react";
import { PART_CARD, PART_COLUMNS } from "~/features/debrief/components/Section/debriefLayout";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_FIGURE, TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  title: string;
  designator: string | null;
  airport: string;
  notes?: string[];
  children: ReactNode;
};

export function PartCard({ title, designator, airport, notes = [], children }: Props) {
  return (
    <section aria-label={title}>
      <TintedCard
        title={title}
        className={PART_CARD}
        aside={
          <span className="flex min-w-0 flex-1 flex-wrap items-baseline justify-end gap-x-4 px-1">
            {notes.map((note) => (
              <span key={note} className={TINTED_MUTED}>
                {note}
              </span>
            ))}
            <span className={TINTED_MUTED}>
              {designator !== null && (
                <>
                  Runway <span className={TINTED_FIGURE}>{designator}</span> at{" "}
                </>
              )}
              <span className={TINTED_FIGURE}>{airport}</span>
            </span>
          </span>
        }
      >
        <div className={PART_COLUMNS}>{children}</div>
      </TintedCard>
    </section>
  );
}
