import React from "react";
import { twMerge } from "tailwind-merge";
import { ReplayCamera } from "~/features/debrief/model/replay.model";

const CAMERAS: { camera: ReplayCamera; label: string }[] = [
  { camera: ReplayCamera.Behind, label: "Behind" },
  { camera: ReplayCamera.Side, label: "Side" },
  { camera: ReplayCamera.Front, label: "Front" },
  { camera: ReplayCamera.Above, label: "Above" },
];

type Props = {
  camera: ReplayCamera | null;
  onChange: (camera: ReplayCamera) => void;
};

export function CameraSwitch({ camera, onChange }: Props) {
  return (
    <fieldset className="grid auto-cols-fr grid-flow-col overflow-hidden rounded-lg border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900">
      <legend className="sr-only">Camera</legend>
      {CAMERAS.map((option, index) => {
        const isActive = option.camera === camera;

        return (
          <button
            key={option.camera}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(option.camera)}
            className={twMerge(
              "flex h-8 cursor-pointer items-center justify-center px-3 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 pointer-coarse:h-11 dark:focus-visible:ring-indigo-400",
              index > 0 && "border-s border-gray-200 dark:border-gray-700",
              isActive
                ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300"
                : "text-gray-700 hover:bg-gray-50 hover:text-gray-900 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white",
            )}
          >
            {option.label}
          </button>
        );
      })}
    </fieldset>
  );
}
