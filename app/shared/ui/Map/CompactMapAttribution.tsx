import React, { useEffect, useId, useRef, useState } from "react";
import { twMerge } from "tailwind-merge";
import { MapAttribution } from "~/shared/ui/Map/MapAttribution";

type Props = {
  className?: string;
};

export function CompactMapAttribution({ className }: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const creditsId = useId();

  useEffect(() => {
    if (!open) return;

    const closeOutside = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);

    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div ref={rootRef} className={twMerge("absolute z-[4]", className)}>
      <button
        type="button"
        aria-label="Map credits"
        aria-expanded={open}
        aria-controls={creditsId}
        onClick={() => setOpen((shown) => !shown)}
        className="group flex size-11 items-center justify-center rounded-full [-webkit-tap-highlight-color:transparent] focus-visible:outline-none"
      >
        <span
          aria-hidden={true}
          className="flex size-7 items-center justify-center rounded-full border border-indigo-200 bg-white/90 text-[13px] leading-none text-indigo-900 transition-colors group-hover:bg-white group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-indigo-500 group-aria-expanded:border-indigo-400 dark:border-indigo-200/30 dark:bg-gray-950/80 dark:text-indigo-100"
        >
          ©
        </span>
      </button>
      <div id={creditsId} hidden={!open}>
        <MapAttribution className="bottom-auto right-1.5 top-[calc(100%-4px)] w-max max-w-[calc(100vw-3rem)] border border-indigo-200 bg-white/95 px-2 py-1 text-indigo-900 shadow-[0_4px_12px_rgb(30_27_75/0.12)] dark:border-indigo-200/30 dark:bg-gray-950/90 dark:text-indigo-100" />
      </div>
    </div>
  );
}
