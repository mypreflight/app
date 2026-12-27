import type { MapProjection } from "~/features/flight/hooks/useMapProjection";
import { MapControlButton, MapControlGroup } from "~/shared/ui/Map/MapControl";

const PROJECTION_OPTIONS: { value: MapProjection; label: string }[] = [
  { value: "mercator", label: "Mercator" },
  { value: "globe", label: "Globe" },
];

type Props = {
  value: MapProjection;
  onChange: (value: MapProjection) => void;
  globeFirst?: boolean;
};

export function MapProjectionSwitch({ value, onChange, globeFirst = false }: Props) {
  const options = globeFirst ? PROJECTION_OPTIONS.toReversed() : PROJECTION_OPTIONS;

  return (
    <MapControlGroup label="Map projection">
      {options.map((option) => (
        <MapControlButton
          className="h-9 px-3.5 text-xs pointer-coarse:h-11"
          key={option.value}
          aria-label={`Map projection: ${option.label}`}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </MapControlButton>
      ))}
    </MapControlGroup>
  );
}
