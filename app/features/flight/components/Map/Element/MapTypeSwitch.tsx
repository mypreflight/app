import { SegmentedControl } from "~/features/flight/components/Map/Element/SegmentedControl";
import type { MapType } from "~/features/flight/hooks/useMapType";

const TYPE_OPTIONS: { value: MapType; label: string }[] = [
  { value: "basic", label: "Basic" },
  { value: "professional", label: "Professional" },
];

type Props = {
  value: MapType;
  onChange: (value: MapType) => void;
};

export function MapTypeSwitch({ value, onChange }: Props) {
  return (
    <SegmentedControl ariaLabel="Map type" value={value} onChange={onChange} options={TYPE_OPTIONS} stretch={true} />
  );
}
