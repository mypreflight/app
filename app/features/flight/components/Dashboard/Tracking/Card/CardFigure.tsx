import type { ReactNode } from "react";
import { twMerge } from "tailwind-merge";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { TINTED_FIGURE, TINTED_MUTED, TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  label: string;
  value: ReactNode;
  unit?: string;
  note?: ReactNode;
  className?: string;
};

export function CardFigure({ label, value, unit, note, className }: Props) {
  return (
    <div className={twMerge("min-w-0", className)}>
      <FigureLabel>{label}</FigureLabel>
      <p className={twMerge(TINTED_FIGURE, "mt-0.5 whitespace-nowrap text-base leading-6")}>
        {value}
        {unit !== undefined && (
          <span className="ms-0.5 text-xs font-normal text-gray-500 dark:text-gray-400">{unit}</span>
        )}
      </p>
      {note !== undefined && <p className={TINTED_MUTED}>{note}</p>}
    </div>
  );
}

type FigureTileProps = {
  className?: string;
  children: ReactNode;
};

/** Up to three figures side by side, set off from the rest of their card. */
export function FigureTile({ className, children }: FigureTileProps) {
  return <div className={twMerge(TINTED_TILE, "grid grid-cols-3 gap-3 p-3", className)}>{children}</div>;
}
