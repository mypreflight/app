import React from "react";
import { twMerge } from "tailwind-merge";

const BONE = "rounded bg-gray-200 dark:bg-gray-700";

export function PilotRotationsLoader() {
  return (
    <div role="status" className="flex animate-pulse flex-col gap-6" aria-busy={true} aria-label="Loading rotations">
      <div className="rounded-2xl border border-gray-200 bg-white px-4 py-3.5 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center gap-3.5">
          <div className={twMerge(BONE, "size-11 rounded-lg")} />
          <div>
            <div className={twMerge(BONE, "h-6 w-64")} />
            <div className={twMerge(BONE, "mt-2 h-4 w-44")} />
          </div>
        </div>
        <div className="mt-6 h-[154px] rounded-lg bg-gray-100 dark:bg-gray-800" />
        <div className="mt-5 flex gap-10">
          {[0, 1, 2].map((figure) => (
            <div key={figure}>
              <div className={twMerge(BONE, "h-7 w-20")} />
              <div className={twMerge(BONE, "mt-1.5 h-3 w-16")} />
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-2xl border border-gray-200 bg-white px-4 py-3.5 dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center justify-between">
          <div className={twMerge(BONE, "h-3 w-20")} />
          <div className={twMerge(BONE, "h-3 w-28")} />
        </div>
        <div className="mt-4 overflow-hidden rounded-xl border border-gray-200/80 dark:border-gray-800">
          {[0, 1, 2].map((row) => (
            <div
              key={row}
              className="flex items-center gap-6 border-b border-gray-200/80 px-4 py-3.5 last:border-b-0 dark:border-gray-800"
            >
              <div className={twMerge(BONE, "size-8 rounded-md")} />
              <div className={twMerge(BONE, "h-4 w-40")} />
              <div className="h-4 flex-1 rounded bg-gray-100 dark:bg-gray-800" />
              <div className={twMerge(BONE, "h-4 w-16")} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
