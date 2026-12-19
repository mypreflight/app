import React from "react";

const ON_SKY = "rounded bg-indigo-900/10 dark:bg-indigo-200/10";
const FIGURES = ["flights", "block-time", "first-flown", "last-flown"];

export function AircraftHistoryHeroLoader() {
  return (
    <div
      aria-hidden={true}
      className="sky-band flex animate-pulse flex-col rounded-2xl border border-indigo-300/60 motion-reduce:animate-none dark:border-indigo-300/20"
    >
      <div className="flex min-h-48 flex-col px-10 pb-8 pt-8 max-sm:px-6">
        <div className={`h-14 w-72 max-w-full ${ON_SKY}`} />
        <div className={`mt-4 h-5 w-48 ${ON_SKY}`} />
        <div className={`mt-2 h-4 w-64 max-w-full ${ON_SKY}`} />
      </div>
      <div className="flex gap-8 border-t border-indigo-900/15 px-10 pb-5 pt-4 dark:border-indigo-200/20 max-sm:px-6">
        {FIGURES.map((figure) => (
          <div key={figure} className="flex flex-col gap-1.5">
            <div className={`h-7 w-16 ${ON_SKY}`} />
            <div className={`h-3 w-14 ${ON_SKY}`} />
          </div>
        ))}
      </div>
    </div>
  );
}
