import React from "react";

const BLOCK = "rounded bg-indigo-900/10 dark:bg-indigo-200/10";

export function CurrentFlightHeroLoader() {
  return (
    <div
      data-sky="day"
      aria-hidden={true}
      className="sky-band relative mt-[calc(min(20cqw,120px)+8px)] flex animate-pulse @max-[480px]:mt-[108px] flex-wrap rounded-2xl border border-indigo-300/60 motion-reduce:animate-none dark:border-indigo-300/20"
    >
      <div className="flex min-w-0 flex-[1_1_0%] flex-col px-8 pb-[22px] pt-7 max-sm:px-4 max-sm:pt-5">
        <div className="flex items-center justify-between gap-3">
          <div className={`h-3.5 w-28 ${BLOCK}`} />
          <div className={`h-6 w-36 ${BLOCK}`} />
        </div>
        <div className={`mt-4 h-16 w-80 max-w-full ${BLOCK}`} />
        <div className={`mt-3 h-7 w-64 max-w-full ${BLOCK}`} />
        <div className={`mt-1.5 h-4 w-72 max-w-full ${BLOCK}`} />
        <div className="mb-14 mt-7 flex flex-wrap gap-x-8 gap-y-3.5">
          {["time", "distance", "block"].map((figure) => (
            <div key={figure} className="flex flex-col gap-1.5">
              <div className={`h-7 w-24 ${BLOCK}`} />
              <div className={`h-3.5 w-28 ${BLOCK}`} />
            </div>
          ))}
        </div>
        <div className="mt-auto flex flex-col gap-3 border-t border-indigo-900/15 pt-3.5 dark:border-indigo-200/20">
          <div className={`h-5 w-40 ${BLOCK}`} />
          <div className={`h-1.5 w-full rounded-full ${BLOCK}`} />
          <div className="mt-1 flex items-center justify-between gap-4">
            <div className={`h-4 w-48 ${BLOCK}`} />
            <div className={`h-10 w-28 rounded-lg ${BLOCK}`} />
          </div>
        </div>
      </div>
      <div className="aspect-[3/2] w-[min(600px,52%)] shrink-0 self-stretch @max-[880px]:hidden" />
    </div>
  );
}
