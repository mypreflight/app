import React from "react";

export function modifierKey(): string {
  if (typeof navigator === "undefined") {
    return "Ctrl";
  }

  return /Mac|iPhone|iPad/.test(navigator.userAgent) ? "⌘" : "Ctrl";
}

type Props = {
  keys: string[];
  onFill?: boolean;
};

export function ShortcutKeys({ keys, onFill = false }: Props) {
  const look = onFill
    ? "bg-black/20 text-white"
    : "border border-gray-200 bg-gray-50 text-gray-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300";

  return (
    <span aria-hidden={true} className="ms-1 inline-flex gap-0.5 @max-[400px]:hidden pointer-coarse:hidden">
      {keys.map((key) => (
        <kbd
          key={key}
          className={`inline-grid h-5 min-w-5 place-items-center rounded px-[5px] font-sans text-xs/none font-semibold ${look}`}
        >
          {key}
        </kbd>
      ))}
    </span>
  );
}
