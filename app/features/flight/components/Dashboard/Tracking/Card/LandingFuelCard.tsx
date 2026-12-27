import { CardFigure, FigureTile } from "~/features/flight/components/Dashboard/Tracking/Card/CardFigure";
import { landingFuel } from "~/features/flight/model/calculation/landingFuel.calculation";
import { fixName } from "~/features/route/model/mapper/fixName.mapper";
import {
  formatSignedTonnesFromKilograms,
  formatTonnesFromKilograms,
} from "~/features/route/model/mapper/routeFigures.mapper";
import type { PlannedRouteFix } from "~/features/route/model/route.model";
import { ABSENT } from "~/features/route/model/routeFigures.model";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  title: string;
  fixes: PlannedRouteFix[];
  /** With it, the card answers the landing weight in place of the difference from the plan. */
  zeroFuelWeightKg?: number | null;
};

const BELOW = "text-red-700 dark:text-red-400";

/** The fuel left on landing: the plan's, moved by what the pilot last reported. */
export function LandingFuelCard({ title, fixes, zeroFuelWeightKg }: Props) {
  const { lastReport, difference, expected, overMinimum } = landingFuel(fixes);
  const showsWeight = zeroFuelWeightKg !== undefined;
  const weight = expected === null || !zeroFuelWeightKg ? null : zeroFuelWeightKg + expected;

  return (
    <TintedCard
      title={title}
      aside={
        <span className={TINTED_MUTED}>
          {lastReport === null || difference === null
            ? "From the flight plan"
            : `From the ${fixName(lastReport.ident)} report`}
        </span>
      }
    >
      <FigureTile>
        {showsWeight ? (
          <CardFigure label="Landing weight" value={formatTonnesFromKilograms(weight)} unit="t" />
        ) : (
          <CardFigure
            label="Against the plan"
            value={difference === null ? ABSENT : formatSignedTonnesFromKilograms(difference)}
            unit={difference === null ? undefined : "t"}
          />
        )}
        <CardFigure label="On landing" value={formatTonnesFromKilograms(expected)} unit="t" />
        <CardFigure
          label="Over minimum"
          value={
            <span className={overMinimum !== null && overMinimum < 0 ? BELOW : undefined}>
              {formatTonnesFromKilograms(overMinimum)}
            </span>
          }
          unit="t"
        />
      </FigureTile>
    </TintedCard>
  );
}
