import { BriefingSectionHeader } from "~/features/airport/components/Briefing/AirportWeatherNow";
import type { AirportNotams } from "~/features/airport/hooks/useAirportBriefings";
import { NotamList } from "~/features/notam/components/NotamList";
import { NotamListEmptyState, NotamListUnavailableState } from "~/features/notam/components/NotamListEmptyState";

type Props = {
  icaoCode: string;
  notams: AirportNotams;
};

export function AirportNotamsBrief({ icaoCode, notams }: Props) {
  const count = notams.status === "ready" && notams.notams !== null ? notams.notams.length : null;

  return (
    <section aria-label="NOTAMs" className="flex min-w-0 flex-col gap-2">
      <BriefingSectionHeader
        title="NOTAMs"
        badge={count === null ? undefined : <span className="font-mono font-medium text-gray-500">{count}</span>}
        aside={<span className="text-xs text-gray-500 dark:text-gray-400">Updated when a flight plan is imported</span>}
      />
      {notams.status === "loading" ? (
        <span aria-busy="true" className="h-20 animate-pulse rounded-xl bg-gray-100 dark:bg-gray-800" />
      ) : notams.notams === null ? (
        <NotamListUnavailableState icaoCode={icaoCode} />
      ) : notams.notams.length === 0 ? (
        <NotamListEmptyState icaoCode={icaoCode} />
      ) : (
        <NotamList notams={notams.notams} />
      )}
    </section>
  );
}
