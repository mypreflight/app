import { type KeyboardEvent, type ReactNode, useEffect, useRef } from "react";
import type { IconType } from "react-icons";
import { LuX } from "react-icons/lu";
import { twMerge } from "tailwind-merge";

/** What sets one part of a window off from the one above it. */
export const MAP_WINDOW_RULE = "border-t border-gray-200 pt-3 dark:border-gray-800";

const ROUND =
  "flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-600 transition-colors focus-visible:outline-2 focus-visible:outline-indigo-500 pointer-coarse:size-11 dark:text-gray-300";

type ActionProps = {
  label: string;
  icon: IconType;
  /** Left out where there is nothing to do, which greys the button. */
  onClick?: () => void;
};

/** A round button beside a window's close button. */
export function MapWindowAction({ label, icon: Icon, onClick }: ActionProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={onClick === undefined}
      onClick={onClick}
      className={twMerge(
        ROUND,
        "enabled:hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-40 dark:enabled:hover:bg-gray-800",
      )}
    >
      <Icon aria-hidden={true} className="size-4" />
    </button>
  );
}

type Props = {
  label: string;
  title: ReactNode;
  subtitle: ReactNode;
  closeLabel: string;
  onClose: () => void;
  actions?: ReactNode;
  className?: string;
  children: ReactNode;
};

/** What a point on the map opens, at the top left under the search: the card MyPreflight Maps hangs there. */
export function MapWindow({ label, title, subtitle, closeLabel, onClose, actions, className, children }: Props) {
  const section = useRef<HTMLElement>(null);

  useEffect(() => section.current?.focus({ preventScroll: true }), []);

  const closeOnEscape = ({ key, target }: KeyboardEvent<HTMLElement>) => {
    // A dialog opened from the window sends its keys here too, and Escape closes only the dialog.
    if (key === "Escape" && section.current?.contains(target as Node)) onClose();
  };

  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-label={label}
      data-map-window=""
      onKeyDown={closeOnEscape}
      className={twMerge(
        "flex min-h-0 w-full flex-col gap-3 overflow-hidden rounded-3xl border border-gray-200 bg-white p-4.5 shadow-sm outline-none dark:border-gray-700 dark:bg-gray-900",
        className,
      )}
    >
      <header className="flex items-start gap-3">
        <div className="min-w-0 flex-1" aria-live="polite">
          <h2 className="text-lg/6 font-bold text-gray-900 dark:text-white">{title}</h2>
          <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">{subtitle}</p>
        </div>
        <div className="-me-1 -mt-1 flex shrink-0 items-center gap-0.5">
          {actions}
          <button
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
            className={twMerge(ROUND, "bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700")}
          >
            <LuX aria-hidden={true} className="size-4" />
          </button>
        </div>
      </header>
      <div className="-mx-4.5 -mb-4.5 flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain px-4.5 pb-4.5">
        {children}
      </div>
    </section>
  );
}
