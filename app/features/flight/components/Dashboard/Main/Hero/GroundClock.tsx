import React from "react";
import { useCountdown } from "~/features/flight/components/Dashboard/Tracking/Progress/useCountdown";
import { isSameUtcDay } from "~/shared/lib/date";
import { padZero } from "~/shared/lib/time";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

const SECONDS_PER_DAY = 86_400;

type GroundSinceProps = {
  since: Date;
};

export function GroundSince({ since }: GroundSinceProps) {
  return (
    <>
      On the ground since{" "}
      <span className="font-mono">
        <FormattedIcaoTime date={since} />
        {!isSameUtcDay(since, new Date()) && (
          <>
            {" "}
            <FormattedIcaoDate date={since} />
          </>
        )}
      </span>
    </>
  );
}

type GroundClockProps = {
  since: Date;
  withSeconds?: boolean;
};

export function GroundClock({ since, withSeconds = true }: GroundClockProps) {
  const elapsed = Math.max(0, -useCountdown(since));
  const days = Math.floor(elapsed / SECONDS_PER_DAY);
  const hours = Math.floor((elapsed % SECONDS_PER_DAY) / 3600);
  const minutes = Math.floor((elapsed % 3600) / 60);
  const seconds = elapsed % 60;

  return (
    <span role="timer">
      <span className="sr-only">
        {days} days {hours} hours {minutes} minutes
      </span>
      <span aria-hidden={true}>
        {days > 0 && (
          <>
            {days}
            <span className="ms-px me-1.5 text-sm font-normal text-indigo-900/80 dark:text-indigo-200">d</span>
          </>
        )}
        {padZero(hours)}:{padZero(minutes)}
        {withSeconds && <span className="text-indigo-900/70 dark:text-indigo-200">:{padZero(seconds)}</span>}
      </span>
    </span>
  );
}
