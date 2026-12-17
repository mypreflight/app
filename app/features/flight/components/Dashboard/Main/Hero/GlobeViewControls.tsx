import React from "react";
import { LuGlobe, LuMapPin, LuRotateCcw } from "react-icons/lu";
import type { LocationGlobeView } from "~/features/flight/components/Dashboard/Main/Hero/LocationGlobeDriver";

const MAP_CONTROL =
  "inline-flex size-9 items-center justify-center rounded-lg border border-indigo-300 bg-white/70 text-indigo-900 transition-colors hover:bg-white hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 aria-pressed:border-indigo-500 aria-pressed:bg-white aria-pressed:text-indigo-700 pointer-coarse:size-11 dark:border-indigo-200/25 dark:bg-gray-950/50 dark:text-indigo-200 dark:hover:bg-gray-950/70 dark:hover:text-white dark:focus-visible:outline-indigo-400 dark:aria-pressed:border-indigo-200/45 dark:aria-pressed:bg-indigo-200/15 dark:aria-pressed:text-white";

export type GlobeGroundControl = {
  label: string;
  title: string;
};

type Props = {
  view: LocationGlobeView;
  ground: GlobeGroundControl | null;
  replayLabel: string;
  onView: (view: LocationGlobeView) => void;
  onReplay: () => void;
};

export function GlobeViewControls({ view, ground, replayLabel, onView, onReplay }: Props) {
  return (
    <fieldset className="absolute bottom-4 left-4 z-[3] m-0 flex gap-1.5 border-0 p-0">
      <legend className="sr-only">Map view</legend>
      <button
        type="button"
        className={MAP_CONTROL}
        aria-label="Show the globe"
        title="Globe"
        aria-pressed={view === "globe"}
        onClick={() => onView("globe")}
      >
        <LuGlobe className="size-4" aria-hidden={true} />
      </button>
      {ground !== null && (
        <button
          type="button"
          className={MAP_CONTROL}
          aria-label={ground.label}
          title={ground.title}
          aria-pressed={view === "ground"}
          onClick={() => onView("ground")}
        >
          <LuMapPin className="size-4" aria-hidden={true} />
        </button>
      )}
      <button type="button" className={MAP_CONTROL} aria-label={replayLabel} title="Replay" onClick={onReplay}>
        <LuRotateCcw className="size-4" aria-hidden={true} />
      </button>
    </fieldset>
  );
}
