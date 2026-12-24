import { type KeyboardEvent, type ReactNode, useEffect, useRef } from "react";
import { LuX } from "react-icons/lu";
import { ClosureLines } from "~/features/airport/components/Briefing/ClosureLines";
import type { RunwaysInUse } from "~/features/airport/model/atis.model";
import type { ClosureSource, ReportedClosure } from "~/features/airport/model/closure.model";
import { LightingType, type Runway, SurfaceType, surfaceTypeOptions } from "~/features/runway";
import { runwayCourse } from "~/features/runway/model/mapper/runwayCourse.mapper";

type Props = {
  runway: Runway;
  closures: ReportedClosure[];
  onOpenSource?: (source: ClosureSource) => void;
  hasAtis: boolean;
  runwaysInUse: RunwaysInUse;
  actions?: ReactNode;
  onClose: () => void;
};

type AtisReading = {
  text: string;
  className: string;
};

function atisReading(runway: Runway, hasAtis: boolean, runwaysInUse: RunwaysInUse): AtisReading {
  if (!hasAtis) {
    return { text: "No current ATIS to say whether it is in use", className: "text-gray-500 dark:text-gray-400" };
  }

  const arrivals = runwaysInUse.arrival.includes(runway.id);
  const departures = runwaysInUse.departure.includes(runway.id);
  const uses = [arrivals ? "arrivals" : null, departures ? "departures" : null].filter((use) => use !== null);

  return uses.length === 0
    ? { text: "Not in use in the ATIS", className: "text-gray-700 dark:text-gray-300" }
    : { text: `In use for ${uses.join(" and ")}`, className: "font-medium text-emerald-700 dark:text-emerald-400" };
}

function detailsOf(runway: Runway): string {
  return [
    runway.surfaceType === SurfaceType.Unknown
      ? null
      : (surfaceTypeOptions.find(({ value }) => value === runway.surfaceType)?.label ?? null),
    runway.lightingType === LightingType.Unknown ? null : runway.lightingType,
    runway.displace === null || runway.displace <= 0 ? null : `Threshold displaced ${runway.displace} m`,
    runway.elevation === null ? null : `Elevation ${runway.elevation} ft`,
  ]
    .filter((part) => part !== null)
    .join(" · ");
}

export function RunwayPopupCard({ runway, closures, onOpenSource, hasAtis, runwaysInUse, actions, onClose }: Props) {
  const cardRef = useRef<HTMLElement>(null);
  const isInUse = [...runwaysInUse.arrival, ...runwaysInUse.departure].includes(runway.id);
  const reading = closures.length > 0 && !isInUse ? null : atisReading(runway, hasAtis, runwaysInUse);
  const details = detailsOf(runway);

  useEffect(() => {
    cardRef.current?.focus({ preventScroll: true });
  }, []);

  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      onClose();
    }
  };

  return (
    <section
      ref={cardRef}
      tabIndex={-1}
      aria-label={`Runway ${runway.designator}`}
      onKeyDown={onKeyDown}
      className={`${closures.length === 0 ? "w-58" : "w-75"} text-start outline-none`}
    >
      <header className="flex items-center gap-2 ps-3 pe-1 pt-1.5">
        <h3 className="font-mono text-base leading-6 font-bold text-gray-900 dark:text-white">{runway.designator}</h3>
        <p className="min-w-0 flex-1 truncate text-xs text-gray-500 dark:text-gray-400">
          {runwayCourse(runway)} · {runway.length}
          {runway.width !== null && ` × ${runway.width}`} m
        </p>
        <button
          type="button"
          aria-label="Close runway details"
          onClick={onClose}
          className="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-gray-500 hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-indigo-500 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
        >
          <LuX aria-hidden className="size-3.5" />
        </button>
      </header>
      <div className="flex flex-col gap-0.5 px-3 pt-0.5 pb-2">
        <ClosureLines closures={closures} onOpenSource={onOpenSource} />
        {reading !== null && <p className={`text-xs ${reading.className}`}>{reading.text}</p>}
        {details !== "" && <p className="text-xs text-gray-700 dark:text-gray-300">{details}</p>}
      </div>
      {actions !== undefined && actions !== null && (
        <div className="border-t border-gray-200 px-3 py-1.5 dark:border-gray-700">{actions}</div>
      )}
    </section>
  );
}
