import React from "react";

const ON_SKY = "rounded bg-indigo-900/10 dark:bg-indigo-200/10";
const ON_PAGE = "rounded bg-gray-200 dark:bg-gray-800";
const CARDS = ["first", "second", "third", "fourth"];
const TOTALS = ["airframes", "types", "airlines", "block-time"];

export function AircraftHistoryLoader() {
  return (
    <div aria-hidden={true} className="flex animate-pulse flex-col gap-8 motion-reduce:animate-none">
      <div className="sky-band rounded-2xl border border-indigo-300/60 px-8 pb-6 pt-6 max-sm:px-5 dark:border-indigo-300/20">
        <div className={`h-9 w-80 max-w-full ${ON_SKY}`} />
        <div className={`mt-2.5 h-4 w-96 max-w-full ${ON_SKY}`} />
        <div className="mt-5 flex gap-8">
          {TOTALS.map((total) => (
            <div key={total} className="flex flex-col gap-1.5">
              <div className={`h-7 w-14 ${ON_SKY}`} />
              <div className={`h-3 w-16 ${ON_SKY}`} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <div className={`h-6 w-56 ${ON_PAGE}`} />
        <div className="grid grid-cols-[repeat(auto-fill,minmax(15rem,1fr))] gap-4">
          {CARDS.map((card) => (
            <div
              key={card}
              className="flex flex-col rounded-2xl border border-gray-200 bg-white px-4 pb-4 dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="relative -mx-1 h-[91px]">
                <div className="absolute inset-x-0 bottom-0 top-[46px] rounded-xl bg-indigo-100 dark:bg-indigo-500/15" />
              </div>
              <div className={`mt-3 h-7 w-28 ${ON_PAGE}`} />
              <div className={`mt-2 h-4 w-36 ${ON_PAGE}`} />
              <div className={`mt-4 h-20 w-full ${ON_PAGE}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
