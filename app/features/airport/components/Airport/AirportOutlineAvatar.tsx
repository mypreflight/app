import React, { type ReactNode } from "react";
import { AirportShape } from "~/features/airport/components/Airport/AirportShape";
import { useAirportOutline } from "~/features/airport/hooks/useAirportOutline";
import { hasOutline } from "~/features/airport/model/calculation/outline.calculation";
import { OptionAvatarFrame } from "~/shared/ui/Form/AdvancedSelect/OptionAvatarFrame";

type Props = {
  airportId: string;
  fallback?: ReactNode;
};

export function AirportOutlineAvatar({ airportId, fallback }: Props) {
  const { ref, shape } = useAirportOutline(airportId);

  return (
    <span ref={ref} className="flex size-9 shrink-0">
      {fallback !== undefined && shape !== undefined && !hasOutline(shape) ? (
        fallback
      ) : (
        <OptionAvatarFrame>
          <AirportShape shape={shape ?? null} />
        </OptionAvatarFrame>
      )}
    </span>
  );
}
