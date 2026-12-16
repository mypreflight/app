import { useThemeMode } from "flowbite-react";
import type React from "react";
import { etopsColor } from "~/features/route/model/mapper/chartColors.mapper";
import { FLIGHT_COLOR, RUNWAY_COLOR } from "~/shared/lib/mapColors";

type Props = {
  hasTrack: boolean;
  hasRings: boolean;
};

type SwatchProps = {
  children: React.ReactNode;
};

function Swatch({ children }: SwatchProps) {
  return <span className="flex h-3 w-6 shrink-0 items-center">{children}</span>;
}

type EntryProps = {
  swatch: React.ReactNode;
  label: string;
};

function Entry({ swatch, label }: EntryProps) {
  return (
    <span className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
      <Swatch>{swatch}</Swatch>
      {label}
    </span>
  );
}

export function ChartLegend({ hasTrack, hasRings }: Props) {
  const ringColor = etopsColor(useThemeMode().computedMode);

  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      <Entry
        label="Filed route"
        swatch={
          <svg viewBox="0 0 24 4" className="w-6" aria-hidden={true}>
            <line x1="0" y1="2" x2="24" y2="2" stroke={FLIGHT_COLOR} strokeWidth="2.5" />
          </svg>
        }
      />
      {hasTrack && (
        <Entry
          label="Oceanic track"
          swatch={
            <svg viewBox="0 0 24 4" className="w-6" aria-hidden={true}>
              <line x1="0" y1="2" x2="24" y2="2" stroke={RUNWAY_COLOR} strokeWidth="2.5" strokeDasharray="2 6" />
            </svg>
          }
        />
      )}
      {hasRings && (
        <>
          <Entry
            label="Rule ring"
            swatch={
              <svg viewBox="0 0 24 4" className="w-6" aria-hidden={true}>
                <line x1="0" y1="2" x2="24" y2="2" stroke={ringColor} strokeWidth="1" />
              </svg>
            }
          />
          <Entry
            label="Threshold ring"
            swatch={
              <svg viewBox="0 0 24 4" className="w-6" aria-hidden={true}>
                <line x1="0" y1="2" x2="24" y2="2" stroke={ringColor} strokeWidth="1" strokeDasharray="3 4" />
              </svg>
            }
          />
        </>
      )}
    </div>
  );
}
