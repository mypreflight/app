import { Tooltip } from "flowbite-react";
import React, { type ReactNode } from "react";
import { LuUnfoldHorizontal, LuZoomIn, LuZoomOut } from "react-icons/lu";

const SEGMENT =
  "flex h-8 w-8 cursor-pointer items-center justify-center text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent pointer-coarse:size-11 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white dark:focus-visible:ring-indigo-400 dark:disabled:text-gray-600";

type ZoomButtonProps = {
  label: string;
  icon: ReactNode;
  disabled: boolean;
  onClick: () => void;
};

function ZoomButton({ label, icon, disabled, onClick }: ZoomButtonProps) {
  return (
    <Tooltip content={label} style="auto">
      <button type="button" aria-label={label} disabled={disabled} onClick={onClick} className={SEGMENT}>
        {icon}
      </button>
    </Tooltip>
  );
}

type Props = {
  label: string;
  wholeLabel: string;
  isZoomed: boolean;
  canZoomIn: boolean;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onReset: () => void;
};

export function ZoomControls({ label, wholeLabel, isZoomed, canZoomIn, onZoomOut, onZoomIn, onReset }: Props) {
  return (
    <fieldset
      aria-label={label}
      className="flex shrink-0 divide-x divide-gray-200 overflow-hidden rounded-lg border border-gray-200 bg-white dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-800"
    >
      <ZoomButton label="Zoom out" icon={<LuZoomOut aria-hidden={true} />} disabled={!isZoomed} onClick={onZoomOut} />
      <ZoomButton label="Zoom in" icon={<LuZoomIn aria-hidden={true} />} disabled={!canZoomIn} onClick={onZoomIn} />
      <ZoomButton
        label={wholeLabel}
        icon={<LuUnfoldHorizontal aria-hidden={true} />}
        disabled={!isZoomed}
        onClick={onReset}
      />
    </fieldset>
  );
}
