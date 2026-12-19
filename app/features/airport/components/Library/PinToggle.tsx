import React from "react";
import { LuPin } from "react-icons/lu";
import { twMerge } from "tailwind-merge";

type Props = {
  code: string;
  pinned: boolean;
  onToggle: () => void;
  className?: string;
};

export function PinToggle({ code, pinned, onToggle, className }: Props) {
  const label = pinned ? `Unpin ${code}` : `Pin ${code}`;

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={pinned}
      aria-label={label}
      title={label}
      className={twMerge(
        "z-10 flex size-8 cursor-pointer items-center justify-center rounded-lg text-gray-500 transition-[opacity,background-color,color] duration-150 hover:bg-gray-100 hover:text-indigo-600 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 pointer-coarse:size-11 pointer-coarse:opacity-100 motion-reduce:transition-none dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-indigo-300",
        pinned
          ? "text-indigo-600 opacity-100 dark:text-indigo-300"
          : "opacity-0 group-focus-within:opacity-100 group-hover:opacity-100",
        className,
      )}
    >
      <LuPin aria-hidden={true} className={twMerge("size-4", pinned && "fill-current")} />
    </button>
  );
}
