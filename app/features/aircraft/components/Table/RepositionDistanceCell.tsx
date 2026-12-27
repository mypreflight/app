import React from "react";

type Props = {
  distance: number;
};

export function RepositionDistanceCell({ distance }: Props) {
  return (
    <span className="mx-auto block w-full max-w-24 text-center">
      <span aria-hidden={true} className="mx-1 my-1 flex h-3 items-center">
        <span className="w-full border-t-2 border-dashed border-gray-300 dark:border-gray-600" />
      </span>
      <span className="block font-mono text-xs/4 tabular-nums text-gray-500 dark:text-gray-400">
        {Math.round(distance).toLocaleString("en-US")} nm
      </span>
    </span>
  );
}
