import { Checkbox } from "flowbite-react";
import { useId } from "react";
import type { IconType } from "react-icons";
import { twMerge } from "tailwind-merge";

/** The tile and its tick are those of `LayerSwitches` on MyPreflight Maps, class for class. */
const TILE =
  "grid min-h-19 cursor-pointer grid-cols-[1fr_auto] rounded-2xl bg-gray-100 p-2.5 text-gray-700 transition-[background-color,color,scale] duration-150 active:scale-[0.96] hover:bg-gray-200 has-checked:bg-indigo-100 has-checked:text-indigo-800 has-checked:hover:bg-indigo-200 motion-reduce:transition-none dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 dark:has-checked:bg-indigo-900/70 dark:has-checked:text-indigo-200 dark:has-checked:hover:bg-indigo-900";
const CHECK =
  "order-2 size-4.5 cursor-pointer rounded-full border-gray-400 not-checked:bg-transparent dark:text-indigo-500 dark:not-checked:bg-transparent";
const UNAVAILABLE = "cursor-not-allowed opacity-50 active:scale-100 hover:bg-gray-100 dark:hover:bg-gray-800";
const DIM =
  "absolute start-9 top-1.5 h-6.5 cursor-pointer rounded-full border border-indigo-300 px-2 text-2xs font-semibold text-indigo-800 hover:bg-indigo-200 focus-visible:outline-2 focus-visible:outline-indigo-500 aria-pressed:border-indigo-600 aria-pressed:bg-indigo-600 aria-pressed:text-white pointer-coarse:min-h-0 pointer-coarse:min-w-0 after:absolute after:-inset-2 dark:border-indigo-700 dark:text-indigo-200 dark:hover:bg-indigo-900 dark:aria-pressed:border-indigo-400 dark:aria-pressed:bg-indigo-400 dark:aria-pressed:text-gray-950";

export type MapFilterTile<K extends string> = {
  key: K;
  label: string;
  icon: IconType;
  /** How many of them the map has; the icon stands in for a number nobody knows. */
  count?: number;
  /** Something true of the tile now, such as that it shows only close up. */
  hint?: string;
  unavailable?: string;
};

type Props<K extends string> = {
  title: string;
  tiles: MapFilterTile<K>[];
  isOn: (key: K) => boolean;
  onChange: (key: K, isOn: boolean) => void;
  /** Left out where the map draws a thing in one strength only. */
  isDimmed?: (key: K) => boolean;
  onDim?: (key: K, isDimmed: boolean) => void;
  className?: string;
};

/** What the map draws, a tile each, tinted while it is on. */
export function MapFilterTiles<K extends string>({
  title,
  tiles,
  isOn,
  onChange,
  isDimmed,
  onDim,
  className,
}: Props<K>) {
  const id = useId();

  return (
    <fieldset aria-label={title} className={twMerge("grid min-w-0 auto-rows-fr grid-cols-2 gap-2", className)}>
      {tiles.map(({ key, label, icon: Icon, count, hint, unavailable }) => {
        const isDisabled = unavailable !== undefined;
        const isShown = isOn(key) && !isDisabled;

        return (
          <div key={key} title={unavailable} className="relative grid min-w-0">
            <label htmlFor={`${id}-${key}`} className={twMerge(TILE, isDisabled && UNAVAILABLE)}>
              <Checkbox
                id={`${id}-${key}`}
                color="indigo"
                aria-label={label}
                aria-describedby={hint === undefined ? undefined : `${id}-${key}-hint`}
                checked={isShown}
                disabled={isDisabled}
                onChange={() => onChange(key, !isShown)}
                className={CHECK}
              />
              <span className="order-3 col-span-2 self-end text-[0.8125rem]/4.5 font-semibold">
                {label}
                {hint !== undefined && (
                  <span id={`${id}-${key}-hint`} className="block text-2xs font-normal">
                    {hint}
                  </span>
                )}
              </span>
              <span className="order-1 font-mono text-[1.0625rem]/5 font-medium">
                {count ?? <Icon aria-hidden className="size-4.5" />}
              </span>
            </label>
            {isShown && isDimmed !== undefined && onDim !== undefined && (
              <button
                type="button"
                aria-label={`Dim ${label}`}
                aria-pressed={isDimmed(key)}
                onClick={() => onDim(key, !isDimmed(key))}
                className={DIM}
              >
                Dim
              </button>
            )}
          </div>
        );
      })}
    </fieldset>
  );
}
