import React from "react";

type Props = {
  city: string;
};

// A postage stamp with an aircraft on it: this flight was the pilot's first landing in the city, the one that
// earned its postcard
export function FirstLandingStamp({ city }: Props) {
  return (
    <svg
      viewBox="0 0 18 18"
      role="img"
      aria-label={`First landing in ${city}`}
      className="size-3.5 shrink-0 text-indigo-500 dark:text-indigo-400"
    >
      <title>{`First landing in ${city}`}</title>
      <rect
        x="1.5"
        y="1.5"
        width="15"
        height="15"
        rx="1.5"
        strokeWidth="1.6"
        strokeDasharray="2 1.6"
        className="fill-white stroke-current dark:fill-gray-900"
      />
      <path
        d="M5 11.5 13 6.5M9.5 7.4 6.6 6.2 5.8 6.7 8 8.4M10.4 9.6 11.2 12.6 10.4 13.1 9.1 10.4"
        fill="none"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-indigo-600 dark:stroke-indigo-300"
      />
    </svg>
  );
}
