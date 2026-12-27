import { LuTriangleAlert } from "react-icons/lu";
import { useReportedClosures } from "~/features/airport/hooks/useReportedClosures";
import type { Airport } from "~/features/airport/model/airport.model";
import { type ClosureSource, ClosureSourceKind } from "~/features/airport/model/closure.model";
import { type ClosureStatement, closureLines } from "~/features/airport/model/mapper/closureWords.mapper";
import { dateToZuluStamp } from "~/shared/ui/Date/zuluStamp";
import { TintedCard } from "~/shared/ui/Layout/TintedCard";
import { TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

type Props = {
  airport: Pick<Airport, "id" | "iataCode">;
};

function sourceWords({ source, validTo, isEndEstimated }: ClosureStatement): string {
  if (source.kind === ClosureSourceKind.Atis || validTo === null) {
    return source.name;
  }

  return `${source.name}, until ${dateToZuluStamp(new Date(validTo))}${isEndEstimated ? " estimated" : ""}`;
}

function unreadWords(unread: ClosureSource[]): string {
  return `${unread.map(({ name }) => name).join(", ")} may close more. Read the full text.`;
}

/** What the ATIS and the NOTAMs close at an airport, for a pilot already on the ground. */
export function ClosedGroundCard({ airport }: Props) {
  const { closures, unread, isMissingNotams } = useReportedClosures(airport.id);
  const lines = closureLines(closures);

  return (
    <TintedCard title={`Closed at ${airport.iataCode}`}>
      {lines.length === 0 && !isMissingNotams && <p className={TINTED_MUTED}>The ATIS and the NOTAMs close nothing.</p>}
      {lines.length > 0 && (
        <ul className="flex flex-col divide-y divide-gray-200/80 dark:divide-gray-800">
          {lines.map(({ place, words, statements }) => (
            <li key={`${place}-${words}`} className="flex items-start gap-2.5 py-2 first:pt-0 last:pb-0">
              <LuTriangleAlert
                aria-hidden={true}
                className="mt-0.5 size-4 shrink-0 text-ground-closed dark:text-ground-closed-dark"
              />
              <div className="min-w-0">
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  <span className="font-semibold text-gray-900 dark:text-white">{place}</span>{" "}
                  {words.charAt(0).toLowerCase() + words.slice(1)}
                </p>
                <p className="text-sm text-gray-700 dark:text-gray-300">
                  {[...new Set(statements.map(sourceWords))].join("; ")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
      {isMissingNotams && <p className={TINTED_MUTED}>The NOTAMs could not be read, so this is the ATIS alone.</p>}
      {unread.length > 0 && <p className={TINTED_MUTED}>{unreadWords(unread)}</p>}
    </TintedCard>
  );
}
