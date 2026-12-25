import React from "react";
import { DATA_QUALITY_ICON, DATA_QUALITY_TONE } from "~/features/airport/components/Airport/dataQuality";
import type { DataQuality } from "~/features/airport/model/airport.model";
import { toHuman } from "~/i18n/translate";

type Props = {
  quality: DataQuality;
};

export function AirportQualityCell({ quality }: Props) {
  const Icon = DATA_QUALITY_ICON[quality];

  return (
    <span className="flex items-center gap-1.5 text-gray-900 dark:text-white">
      <Icon aria-hidden={true} className={`size-4 shrink-0 ${DATA_QUALITY_TONE[quality]}`} />
      {toHuman.airport.dataQuality(quality)}
    </span>
  );
}
