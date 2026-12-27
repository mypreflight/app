import React, { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { LuArrowLeft, LuArrowRight, LuChevronDown, LuLocateFixed } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { useFirName } from "~/features/airspace/hooks/useFirName";
import { FIX_GRID, FixFigure } from "~/features/route/components/Chart/FixFigure";
import { WindLevels, windRows } from "~/features/route/components/Chart/WindLevels";
import { FixFuelReport } from "~/features/route/components/FuelReport/FixFuelReport";
import { fixName } from "~/features/route/model/mapper/fixName.mapper";
import {
  formatBearing,
  formatCelsius,
  formatDistance,
  formatElapsed,
  formatTonnesFromKilograms,
  formatWind,
} from "~/features/route/model/mapper/routeFigures.mapper";
import type { ReportFixFuel } from "~/features/route/model/route.model";
import { ABSENT } from "~/features/route/model/routeFigures.model";
import type { FixInsight } from "~/features/route/model/routeInsights.model";
import type { AltitudeScale } from "~/shared/lib/altitude";
import { formatCoordinates } from "~/shared/lib/formatGeo";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { FormattedAltitude } from "~/shared/ui/Display/FormattedAltitude";
import { MAP_WINDOW_RULE, MapWindow, MapWindowAction } from "~/shared/ui/Map/MapWindow";

type SectionProps = {
  title: string;
  defaultOpen?: boolean;
  hidden?: boolean;
  children: React.ReactNode;
};

function FixSection({ title, defaultOpen = true, hidden, children }: SectionProps) {
  const [choice, setChoice] = useState<boolean | null>(null);
  const isOpen = choice ?? defaultOpen;
  const sectionRef = useRef<HTMLElement>(null);

  function toggle() {
    flushSync(() => setChoice(!isOpen));

    if (!isOpen) {
      sectionRef.current?.scrollIntoView({ block: "nearest" });
    }
  }

  return (
    <section
      ref={sectionRef}
      hidden={hidden}
      className={twMerge(
        MAP_WINDOW_RULE,
        !isOpen && "bg-white last:sticky last:-bottom-4.5 last:-mb-4.5 last:pb-4.5 dark:bg-gray-900",
      )}
    >
      <h3>
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={toggle}
          className="flex w-full cursor-pointer items-center justify-between gap-3 rounded text-gray-500 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-indigo-500 pointer-coarse:min-h-11 dark:text-gray-400 dark:hover:text-white"
        >
          <FigureLabel className="text-current dark:text-current">{title}</FigureLabel>
          <LuChevronDown
            aria-hidden={true}
            className={twMerge(
              "size-4 transition-transform duration-150 motion-reduce:transition-none",
              isOpen && "rotate-180",
            )}
          />
        </button>
      </h3>
      {isOpen && <div className="mt-2">{children}</div>}
    </section>
  );
}

type FixHeightFigureProps = {
  label: string;
  feet: number | null;
  scale: AltitudeScale;
};

function FixHeightFigure({ label, feet, scale }: FixHeightFigureProps) {
  return <FixFigure label={label} value={feet === null ? ABSENT : <FormattedAltitude feet={feet} scale={scale} />} />;
}

type Props = {
  insight: FixInsight;
  onClose: () => void;
  onCenter: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
  canReportFuel?: boolean;
  takeoffTime?: Date | null;
  onReportFuel?: ReportFixFuel;
  className?: string;
};

export function FixInfoCard({
  insight,
  onClose,
  onCenter,
  onPrevious,
  onNext,
  canReportFuel = false,
  takeoffTime = null,
  onReportFuel,
  className,
}: Props) {
  const { fix } = insight;
  const levelIsBetweenForecasts = windRows(fix).length > fix.wind.levels.length;
  const name = fixName(fix.ident);
  const leg = fix.viaAirway === null ? fix.stage : `${fix.viaAirway} · ${fix.stage}`;
  const firName = useFirName(fix.fir);

  return (
    <MapWindow
      label={`Fix ${name}`}
      title={<span className="block truncate font-mono">{name}</span>}
      subtitle={<span className="block truncate font-mono font-medium text-gray-700 dark:text-gray-200">{leg}</span>}
      closeLabel={`Close ${name}`}
      onClose={onClose}
      actions={
        <>
          <MapWindowAction label="Previous fix" icon={LuArrowLeft} onClick={onPrevious} />
          <MapWindowAction label="Next fix" icon={LuArrowRight} onClick={onNext} />
          <MapWindowAction label={`Center on ${name}`} icon={LuLocateFixed} onClick={onCenter} />
        </>
      }
      className={className}
    >
      <FixSection title="Meta">
        <dl className={FIX_GRID}>
          <FixFigure
            label="Position"
            value={formatCoordinates(fix.latitude, fix.longitude)}
            className="col-span-2 min-[360px]:col-span-3"
          />
          <FixFigure label="Track mag" value={formatBearing(fix.trackMag)} />
          <FixFigure
            label="FIR"
            value={fix.fir ?? ABSENT}
            suffix={firName}
            valueClassName="whitespace-normal"
            className="col-span-2"
          />
          <FixHeightFigure label="MORA" feet={fix.mora} scale="feet" />
          <FixFigure label="Track true" value={formatBearing(fix.trackTrue)} />
        </dl>
      </FixSection>

      <FixSection title="Flight fix">
        <dl className={FIX_GRID}>
          <FixHeightFigure label="Tropopause" feet={fix.tropopause} scale="auto" />
          <FixFigure label="ISA dev" value={formatCelsius(fix.isaDeviation)} suffix="°C" />
          <FixHeightFigure label="Altitude" feet={fix.altitude} scale="auto" />
          <FixFigure label="Wind" value={formatWind(fix.wind.direction, fix.wind.speed)} />
          <FixFigure label="ETE" value={formatElapsed(fix.elapsedSeconds)} />
          <FixFigure label="From last fix" value={formatDistance(fix.distanceNm)} suffix="nm" />
          <FixFigure label="From start" value={formatDistance(insight.cumulativeDistanceNm)} suffix="nm" />
        </dl>
      </FixSection>

      <FixSection title="Fuel, from the flight plan">
        <dl className={FIX_GRID}>
          <FixFigure label="EFOB" value={formatTonnesFromKilograms(fix.fuel.plannedOnBoard)} suffix="t" />
          <FixFigure label="MFOB" value={formatTonnesFromKilograms(fix.fuel.minimumOnBoard)} suffix="t" />
          <FixFigure label="Burn to here" value={formatTonnesFromKilograms(fix.fuel.used)} suffix="t" />
          <FixFigure label="Leg burn" value={formatTonnesFromKilograms(fix.fuel.leg)} suffix="t" />
        </dl>
        <div className="mt-2.5 empty:hidden">
          <FixFuelReport
            key={fix.ordinal}
            fix={fix}
            canReport={canReportFuel}
            takeoffTime={takeoffTime}
            onReport={onReportFuel}
          />
        </div>
      </FixSection>

      <FixSection
        title="Wind and environment"
        defaultOpen={levelIsBetweenForecasts}
        hidden={fix.wind.levels.length === 0}
      >
        <WindLevels rows={windRows(fix)} />
      </FixSection>
    </MapWindow>
  );
}
