import { twMerge } from "tailwind-merge";
import { Countdown } from "~/features/flight/components/Dashboard/Tracking/Card/MomentNote";
import { ZuluTime } from "~/features/flight/components/Dashboard/Tracking/Card/ZuluTime";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { TINTED_FIGURE } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  label: string;
  at: Date;
  now: Date;
  /** As large as the moment it stands beside. */
  isLarge?: boolean;
};

export function TimeAhead({ label, at, now, isLarge = false }: Props) {
  return (
    <div className="min-w-0">
      <FigureLabel>{label}</FigureLabel>
      <ZuluTime at={at} className={twMerge(TINTED_FIGURE, "block", isLarge ? "text-3xl/9" : "text-2xl/8")} />
      <p className="mt-0.5 text-sm">
        <Countdown at={at} now={now} />
      </p>
    </div>
  );
}
