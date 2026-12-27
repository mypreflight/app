import type { EtopsRing } from "~/features/route/model/etopsRings.model";

type Props = {
  ring: EtopsRing;
};

/** A ring's name on its line. A circle has its airport in the middle; a limit runs far from its own, so it names it. */
export function RingLabel({ ring }: Props) {
  return (
    <span className={`map-ring-label map-ring-label--${ring.kind}`}>
      {ring.kind === "rule" && <span className="font-mono">{ring.airport} </span>}
      {ring.value} {ring.unit}
    </span>
  );
}
