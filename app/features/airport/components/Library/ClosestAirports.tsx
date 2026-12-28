import type { ReactNode } from "react";
import { LIBRARY_LIST } from "~/features/airport/components/Library/libraryLayout";
import { MissingAirportPicture } from "~/features/airport/components/Library/MissingAirportPicture";
import { type ClosestAirport, looksLikeCode } from "~/features/airport/model/calculation/closestAirports.calculation";

type Props = {
  query: string;
  closest: ClosestAirport[];
  renderRow: (closest: ClosestAirport) => ReactNode;
};

/** What a search that found nothing probably meant, as on MyPreflight Maps. */
export function ClosestAirports({ query, closest, renderRow }: Props) {
  const typed = query.trim();
  const isByCode = closest.length > 0 ? closest[0].letter !== null : looksLikeCode(typed);

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center pt-2 text-center">
        <MissingAirportPicture />
        <div role="status" className="mt-3">
          <p className="text-lg/7 font-bold wrap-anywhere text-gray-900 dark:text-white">
            {isByCode ? (
              <>
                <span className="font-mono">{typed.toUpperCase()}</span> isn’t in the library
              </>
            ) : (
              <>No airport matches “{typed}”</>
            )}
          </p>
          <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
            {closest.length > 0
              ? "Did you mean one of these?"
              : "Check the code, or search by city. An airport joins the library when a flight plan uses it."}
          </p>
        </div>
      </div>
      {closest.length > 0 && (
        <ul aria-label={isByCode ? "One letter away" : "Closest names"} className={LIBRARY_LIST}>
          {closest.map(renderRow)}
        </ul>
      )}
    </div>
  );
}
