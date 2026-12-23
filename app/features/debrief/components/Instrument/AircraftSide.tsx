import React from "react";

export const AIRCRAFT_LENGTH = 200;
export const MAIN_WHEELS: readonly [number, number] = [88, 19];

type Props = {
  isGearDown: boolean;
};

export function AircraftSide({ isGearDown }: Props) {
  return (
    <g>
      <path d="M14 -5L-2 -11H4L34 -4Z" className="fill-gray-400 dark:fill-gray-500" />
      <path d="M12 -7L1 -37H13L44 -9Z" className="fill-indigo-600 dark:fill-indigo-500" />
      {isGearDown && (
        <g className="fill-gray-800 stroke-gray-600 dark:fill-gray-300 dark:stroke-gray-400">
          <path d="M88 8V16M173 8V16" strokeWidth={2} fill="none" />
          <circle cx={84} cy={16.2} r={2.8} stroke="none" />
          <circle cx={92} cy={16.2} r={2.8} stroke="none" />
          <circle cx={173} cy={16.8} r={2.2} stroke="none" />
        </g>
      )}
      <path
        d="M2 -6C18 -9 40 -9 60 -9H168C183 -9 195 -4 199 1C200 5 188 9 170 9H80C50 9 26 3 2 -3Z"
        strokeWidth={1}
        className="fill-white stroke-gray-500 dark:fill-gray-200 dark:stroke-gray-400"
      />
      <path d="M44 -2H172" strokeWidth={2} strokeDasharray="1.6 2.6" className="stroke-gray-500" />
      <path d="M181 -5L189 -2.5L183 -1.5H179Z" className="fill-gray-700" />
      <path
        d="M112 8H131C135 8 136 10 136 12.5C136 15 135 17 131 17H116C111 17 107 14 105 12Z"
        className="fill-gray-500 dark:fill-gray-500"
      />
      <path d="M132 5C120 7 104 8 92 7L56 -5L62 -6.5L104 1.5Z" className="fill-gray-400 dark:fill-gray-400" />
    </g>
  );
}
