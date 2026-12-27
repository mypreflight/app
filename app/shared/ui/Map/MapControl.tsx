import type { ComponentPropsWithRef, ReactNode } from "react";
import { LuMinus, LuPlus } from "react-icons/lu";
import { twMerge } from "tailwind-merge";

const FRAME =
  "flex w-fit max-w-full overflow-hidden rounded-full border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900";

const PART = "flex shrink-0 items-center justify-center gap-2 whitespace-nowrap text-[0.8125rem] font-medium";

const BUTTON =
  "h-11.5 min-w-11.5 cursor-pointer text-gray-700 transition-colors hover:bg-gray-50 hover:text-gray-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 aria-pressed:bg-indigo-50 aria-pressed:text-indigo-700 aria-expanded:bg-indigo-50 aria-expanded:text-indigo-700 dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-white dark:aria-pressed:bg-gray-700 dark:aria-pressed:text-white dark:aria-expanded:bg-gray-700 dark:aria-expanded:text-white";

/** `ROUND_BUTTON` of MyPreflight Maps, class for class. */
const ROUND_BUTTON =
  "flex size-12 shrink-0 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 transition-[background-color,scale] active:scale-90 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 motion-reduce:transition-none dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800";
const ROUND_BUTTON_ON =
  "aria-expanded:text-indigo-600 aria-pressed:text-indigo-600 dark:aria-expanded:text-indigo-400 dark:aria-pressed:text-indigo-400";

/** Its `ZoomStep`. */
const ZOOM_STEP =
  "flex size-11 cursor-pointer items-center justify-center text-gray-700 hover:bg-gray-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 dark:text-gray-200 dark:hover:bg-gray-800";

type GroupProps = {
  label: string;
  className?: string;
  children: ReactNode;
};

/** The one frame for what a pilot presses along a map's edge: links, the vertical profile. */
export function MapControlGroup({ label, className, children }: GroupProps) {
  return (
    <fieldset
      aria-label={label}
      className={twMerge(FRAME, "min-w-0 divide-x divide-gray-200 dark:divide-gray-700", className)}
    >
      {children}
    </fieldset>
  );
}

type ButtonProps = Omit<ComponentPropsWithRef<"button">, "type"> & {
  icon?: ReactNode;
};

/** Icon only when it has no text; then it needs an `aria-label`. */
export function MapControlButton({ icon, className, children, ...button }: ButtonProps) {
  return (
    <button
      type="button"
      {...button}
      className={twMerge(PART, BUTTON, children !== undefined && "px-4", "[&_svg]:size-5", className)}
    >
      {icon}
      {children}
    </button>
  );
}

type ReadingProps = ComponentPropsWithRef<"div">;

/** Something the map says in the same frame, which cannot be pressed. */
export function MapControlReading({ className, children, ...reading }: ReadingProps) {
  return (
    <div {...reading} className={twMerge(FRAME, PART, "h-9 px-3.5 text-gray-700 dark:text-gray-200", className)}>
      {children}
    </div>
  );
}

type RoundButtonProps = Omit<ComponentPropsWithRef<"button">, "type">;

/** A round button over the map, such as the one that opens its filters. */
export function MapRoundButton({ className, children, ...button }: RoundButtonProps) {
  return (
    <button
      type="button"
      {...button}
      className={twMerge(ROUND_BUTTON, ROUND_BUTTON_ON, "cursor-pointer [&_svg]:size-5", className)}
    >
      {children}
    </button>
  );
}

type ZoomProps = {
  onZoomIn: () => void;
  onZoomOut: () => void;
  className?: string;
};

/** Stands in the map's bottom right corner, as on MyPreflight Maps. */
export function MapZoomControl({ onZoomIn, onZoomOut, className }: ZoomProps) {
  return (
    <fieldset
      aria-label="Map zoom"
      className={twMerge(
        "flex w-fit min-w-0 flex-col divide-y divide-gray-200 overflow-hidden rounded-full border border-gray-200 bg-white dark:divide-gray-700 dark:border-gray-700 dark:bg-gray-900",
        className,
      )}
    >
      <button type="button" aria-label="Zoom in" onClick={onZoomIn} className={ZOOM_STEP}>
        <LuPlus aria-hidden className="size-5" />
      </button>
      <button type="button" aria-label="Zoom out" onClick={onZoomOut} className={ZOOM_STEP}>
        <LuMinus aria-hidden className="size-5" />
      </button>
    </fieldset>
  );
}
