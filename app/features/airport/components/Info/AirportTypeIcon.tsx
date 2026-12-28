import { AerodromeType } from "~/features/airport/model/airport.model";

type Props = {
  type: AerodromeType;
};

/** The icon MyPreflight Maps gives this kind of airport. */
export function AirportTypeIcon({ type }: Props) {
  return (
    <svg aria-hidden viewBox="-7 -7 14 14" className="airport-type-icon">
      {(type === AerodromeType.InternationalHub || type === AerodromeType.Local) && (
        <circle className="airport-icon-ring" />
      )}
      {type === AerodromeType.InternationalHub && <circle className="airport-icon-core" />}
      {type === AerodromeType.Commercial && <circle className="airport-icon-disc" />}
      {type === AerodromeType.Business && <rect className="airport-icon-diamond" />}
    </svg>
  );
}
