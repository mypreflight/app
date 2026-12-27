import type { ResolvedBlockTime } from "~/features/flight/model/blockEvents.model";
import { punctualityWords, untilWords } from "~/features/flight/model/mapper/momentWords.mapper";

type CountdownProps = {
  at: Date;
  now: Date;
};

/** How far a time is from now, as easy to read as the time it stands under. */
export function Countdown({ at, now }: CountdownProps) {
  return <span className="font-semibold text-gray-900 dark:text-white">{untilWords(at, now)}</span>;
}

type Props = {
  moment: ResolvedBlockTime;
  now: Date;
};

export function MomentNote({ moment, now }: Props) {
  return (
    <>
      {moment.provenance !== "actual" && <Countdown at={moment.time} now={now} />}
      {moment.provenance === "estimated" && " · "}
      {moment.provenance !== "scheduled" && punctualityWords(moment.time, moment.scheduled)}
    </>
  );
}
