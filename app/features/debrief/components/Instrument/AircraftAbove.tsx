import React from "react";

type Props = {
  isShadow?: boolean;
};

export function AircraftAbove({ isShadow = false }: Props) {
  return (
    <path
      d="M12 0L9 -1.4H3L-3 -10H-5.5L-2.5 -1.4H-8L-10.5 -4H-12L-10.8 0L-12 4H-10.5L-8 1.4H-2.5L-5.5 10H-3L3 1.4H9Z"
      strokeWidth={isShadow ? 0 : 1.5}
      strokeLinejoin="round"
      className={isShadow ? "fill-gray-900/25 dark:fill-black/40" : "fill-white stroke-gray-900 [paint-order:stroke]"}
    />
  );
}
