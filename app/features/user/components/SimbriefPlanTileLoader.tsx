import React from "react";
import { twMerge } from "tailwind-merge";

const BAR = "rounded bg-gray-200 dark:bg-gray-800";

type BarProps = {
  className: string;
};

function Bar({ className }: BarProps) {
  return <div className={twMerge(BAR, className)} />;
}

type EndpointLoaderProps = {
  align: "left" | "right";
};

function EndpointLoader({ align }: EndpointLoaderProps) {
  return (
    <div className={twMerge("flex flex-col gap-2", align === "right" && "items-end")}>
      <Bar className="h-6 w-14" />
      <Bar className="h-3 w-20" />
    </div>
  );
}

type LineProps = {
  className: string;
  bar: string;
};

function Line({ className, bar }: LineProps) {
  return (
    <div className={twMerge("flex items-center", className)}>
      <Bar className={bar} />
    </div>
  );
}

type TimeLoaderProps = {
  align: "left" | "right";
};

function TimeLoader({ align }: TimeLoaderProps) {
  return (
    <div className={twMerge("flex flex-col", align === "right" && "items-end")}>
      <Line className="h-4" bar="h-3 w-12" />
      <Line className="h-4" bar="h-3 w-20" />
      <Line className="mt-0.5 h-6" bar="h-5 w-14" />
      <Line className="mt-0.5 h-4" bar="h-3 w-12" />
    </div>
  );
}

function BlockLoader() {
  return (
    <div className="flex flex-col items-center">
      <Line className="h-4" bar="h-3 w-12" />
      <Line className="mt-0.5 h-6" bar="h-5 w-16" />
    </div>
  );
}

export function SimbriefPlanTileLoader() {
  return (
    <div role="status" className="flex flex-col divide-y divide-gray-200 dark:divide-gray-800">
      <span className="sr-only">Loading your latest plan…</span>
      <div aria-hidden={true} className="animate-pulse pb-4 motion-reduce:animate-none">
        <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_minmax(0,1fr)] items-start gap-3">
          <EndpointLoader align="left" />
          <div className="mt-3 border-t border-dashed border-gray-200 dark:border-gray-800" />
          <EndpointLoader align="right" />
        </div>
        <Bar className="mt-3 h-3 w-36" />
      </div>
      <div
        aria-hidden={true}
        className="grid animate-pulse grid-cols-3 items-start gap-3 py-4 motion-reduce:animate-none"
      >
        <TimeLoader align="left" />
        <BlockLoader />
        <TimeLoader align="right" />
      </div>
      <div aria-hidden={true} className="flex animate-pulse items-center gap-4 pt-4 motion-reduce:animate-none">
        <div className="aspect-[16/9] w-28 shrink-0 rounded-lg bg-gray-100 dark:bg-gray-900" />
        <div className="flex flex-col">
          <Line className="h-4" bar="h-3 w-16" />
          <Line className="mt-0.5 h-6" bar="h-5 w-20" />
          <Line className="mt-0.5 h-4" bar="h-3 w-24" />
        </div>
      </div>
    </div>
  );
}
