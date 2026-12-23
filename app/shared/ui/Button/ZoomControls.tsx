import { Tooltip } from "flowbite-react";
import React, { type ReactNode } from "react";
import { LuUnfoldHorizontal, LuZoomIn, LuZoomOut } from "react-icons/lu";
import { twMerge } from "tailwind-merge";

export type ZoomControlsSize = "sm" | "md";

const SEGMENT =
  "flex cursor-pointer items-center justify-center text-gray-700 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent pointer-coarse:size-11 dark:text-gray-300 dark:hover:bg-gray-800 dark:hover:text-white dark:focus-visible:ring-indigo-400 dark:disabled:text-gray-600";

const SIZES: Record<ZoomControlsSize, string> = {
  sm: "size-6",
  md: "size-8",
};

type ZoomButtonProps = {
  size: ZoomControlsSize;
  label: string;
  icon: ReactNode;
  disabled: boolean;
  onClick: () => void;
};

function ZoomButton({ size, label, icon, disabled, onClick }: ZoomButtonProps) {
  return (
    <Tooltip content={label} style="auto">
      <button
        type="button"
        aria-label={label}
        disabled={disabled}
        onClick={onClick}
        className={twMerge(SEGMENT, SIZES[size])}
      >
        {icon}
      </button>
    </Tooltip>
  );
}

type Props = {
  size?: ZoomControlsSize;
  label: string;
  wholeLabel: string;
  isZoomed: boolean;
  canZoomIn: boolean;
  onZoomOut: () => void;
  onZoomIn: () => void;
  onReset: () => void;
};

export function ZoomControls({
  size = "md",
  label,
  wholeLabel,
  isZoomed,
  canZoomIn,
  onZoomOut,
  onZoomIn,
  onReset,
}: Props) {
  return (
    <fieldset
      aria-label={label}
      className="flex shrink-0 divide-x divide-gray-200 overflow-hidden rounded-lg border border-gray-200 bg-white dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-800"
    >
      <ZoomButton
        size={size}
        label="Zoom out"
        icon={<LuZoomOut aria-hidden={true} />}
        disabled={!isZoomed}
        onClick={onZoomOut}
      />
      <ZoomButton
        size={size}
        label="Zoom in"
        icon={<LuZoomIn aria-hidden={true} />}
        disabled={!canZoomIn}
        onClick={onZoomIn}
      />
      <ZoomButton
        size={size}
        label={wholeLabel}
        icon={<LuUnfoldHorizontal aria-hidden={true} />}
        disabled={!isZoomed}
        onClick={onReset}
      />
    </fieldset>
  );
}
