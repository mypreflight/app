import { Badge, Table, TableBody, TableCell, TableHead, TableHeadCell, TableRow, Tooltip } from "flowbite-react";
import React, { useId, useMemo, useState } from "react";
import { twMerge } from "tailwind-merge";
import { CABIN_SHORT_LABELS } from "~/features/cabin-layout/lib/seatAppearance";
import { type CabinSeatMap, Deck } from "~/features/cabin-layout/model";
import { CabinOccupancyPanel } from "~/features/flight/components/Cabin/CabinOccupancyPanel";
import { SegmentedControl } from "~/features/flight/components/Map/Element/SegmentedControl";
import { type LayoutMismatch, newerSeatMapRevision } from "~/features/flight/lib/manifest";
import { bySeat, cabinCounts, requestCounts, requestedServices } from "~/features/flight/lib/passengerInformation";
import {
  type FlightManifest,
  type ManifestPassenger,
  PassengerStatus,
  type SpecialServiceRequest,
} from "~/features/flight/model";
import { toHuman } from "~/i18n/translate";
import { FieldLabel } from "~/shared/ui/Display/FieldLabel";
import { FilterChoice } from "~/shared/ui/Filter/FilterChoice";

type PilView = "list" | "seat-map";

type Props = {
  manifest: FlightManifest;
  seatMap: CabinSeatMap | null;
  mismatch: LayoutMismatch | null;
  request: SpecialServiceRequest | null;
  onRequestChange: (request: SpecialServiceRequest | null) => void;
};

const VIEWS: { value: PilView; label: string }[] = [
  { value: "list", label: "List" },
  { value: "seat-map", label: "Seat map" },
];

const tableTheme = {
  root: {
    base: "w-auto @min-[55rem]:w-full",
  },
  head: {
    cell: {
      base: "sticky top-0 z-10 bg-gray-50 px-2.5 py-2 sm:px-2.5 dark:bg-gray-800",
    },
  },
  body: {
    cell: {
      base: "px-2.5 py-1.5 sm:px-2.5 sm:py-1.5",
    },
  },
};

export function PassengerInformationList({ manifest, seatMap, mismatch, request, onRequestChange }: Props) {
  const [view, setView] = useState<PilView>("list");
  const passengers = manifest.passengers;
  const seated = useMemo(() => bySeat(passengers), [passengers]);
  const services = useMemo(() => requestedServices(passengers), [passengers]);
  const counts = useMemo(() => requestCounts(services), [services]);
  const cabins = useMemo(() => cabinCounts(passengers), [passengers]);
  const shown = request === null ? seated : services.filter((service) => service.ssr === request);
  const noShows = passengers.filter((passenger) => passenger.status === PassengerStatus.NoShow).length;
  const redrawnRevision = newerSeatMapRevision(manifest, seatMap);
  const requestsLabelId = useId();

  const breakdown = [
    ...cabins.map(({ cabin, count }) => ({ key: cabin, label: toHuman.cabinLayout.cabinClass(cabin), count })),
    ...(noShows > 0 ? [{ key: "no-show", label: noShows === 1 ? "No-show" : "No-shows", count: noShows }] : []),
  ];

  return (
    <div className="@container flex flex-col gap-4 md:h-full">
      <div className="flex flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="flex items-baseline gap-1.5">
              <span className="font-mono text-lg font-bold tabular-nums text-gray-900 dark:text-white">
                {passengers.length}
              </span>
              <span className="text-sm text-gray-500 dark:text-gray-400">
                {passengers.length === 1 ? "passenger" : "passengers"}
              </span>
            </p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {breakdown.map(({ key, label, count }, index) => (
                <React.Fragment key={key}>
                  <span className="whitespace-nowrap">
                    {label}{" "}
                    <span className="font-mono font-bold tabular-nums text-gray-700 dark:text-gray-200">{count}</span>
                    {index < breakdown.length - 1 && (
                      <span aria-hidden={true} className="ms-1.5">
                        ·
                      </span>
                    )}
                  </span>{" "}
                </React.Fragment>
              ))}
            </p>
          </div>
          <div className="shrink-0 @min-[55rem]:hidden">
            <SegmentedControl ariaLabel="Show passengers" value={view} onChange={setView} options={VIEWS} />
          </div>
        </div>

        {counts.length > 0 && (
          <fieldset
            aria-labelledby={requestsLabelId}
            className="m-0 flex min-w-0 flex-col gap-1.5 border-0 p-0 sm:flex-row sm:items-start sm:gap-3"
          >
            <FieldLabel id={requestsLabelId} className="shrink-0 sm:flex sm:h-7.5 sm:items-center">
              Requests
            </FieldLabel>
            <div className="flex min-w-0 flex-wrap gap-1.5">
              <FilterChoice label="All" isSelected={request === null} onSelect={() => onRequestChange(null)} />
              {counts.map(({ request: code, count }) => (
                <FilterChoice
                  key={code}
                  label={code}
                  count={count}
                  isSelected={request === code}
                  onSelect={() => onRequestChange(request === code ? null : code)}
                />
              ))}
            </div>
          </fieldset>
        )}
      </div>

      <div className="flex flex-col gap-4 md:min-h-0 @min-[55rem]:flex-row @min-[55rem]:items-start">
        <div
          className={twMerge(
            "md:min-h-0 md:overflow-y-auto @min-[55rem]:block @min-[55rem]:max-h-full @min-[55rem]:w-76 @min-[55rem]:shrink-0",
            view === "seat-map" ? "block" : "hidden",
          )}
        >
          <CabinOccupancyPanel
            manifest={manifest}
            seatMap={redrawnRevision === null ? seatMap : null}
            mismatch={mismatch}
            redrawnRevision={redrawnRevision}
            request={request}
            orientation="vertical"
            compactFacts
          />
        </div>
        <PassengerTable passengers={shown} className={view === "list" ? undefined : "hidden"} />
      </div>
    </div>
  );
}

function showFullNameWhenCut(event: React.PointerEvent<HTMLSpanElement>) {
  const name = event.currentTarget;
  name.title = name.scrollWidth > name.clientWidth ? (name.textContent ?? "") : "";
}

function PassengerTable({ passengers, className }: { passengers: ManifestPassenger[]; className?: string }) {
  return (
    <div
      className={twMerge(
        "w-fit max-w-full overflow-auto rounded-xl border border-gray-200 md:min-h-0 dark:border-gray-700 @min-[55rem]:block @min-[55rem]:max-h-full @min-[55rem]:min-w-0 @min-[55rem]:flex-1",
        className,
      )}
    >
      <Table theme={tableTheme}>
        <TableHead>
          <TableRow>
            <TableHeadCell>Seat</TableHeadCell>
            <TableHeadCell>Passenger</TableHeadCell>
            <TableHeadCell>Request</TableHeadCell>
            <TableHeadCell>PNR</TableHeadCell>
          </TableRow>
        </TableHead>
        <TableBody className="divide-y">
          {passengers.map((passenger) => (
            <TableRow key={`${passenger.deck}-${passenger.designator}`}>
              <TableCell className="whitespace-nowrap">
                <span className="font-mono font-bold text-gray-900 dark:text-white">{passenger.designator}</span>
                <span className="ms-2 text-xs text-gray-500 dark:text-gray-400">
                  {CABIN_SHORT_LABELS[passenger.cabin]}
                  {passenger.deck === Deck.Upper && ", upper deck"}
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap font-medium text-gray-900 dark:text-white">
                <span className="flex items-center gap-2">
                  <span className="max-w-52 truncate" onPointerEnter={showFullNameWhenCut}>
                    {passenger.name}
                  </span>
                  {passenger.status === PassengerStatus.NoShow && (
                    <Badge color="warning" size="xs" className="shrink-0">
                      No-show
                    </Badge>
                  )}
                </span>
              </TableCell>
              <TableCell className="whitespace-nowrap">
                {passenger.ssr === null ? (
                  <span className="text-gray-500 dark:text-gray-400">—</span>
                ) : (
                  <Tooltip content={toHuman.flight.specialServiceRequest(passenger.ssr)}>
                    <span className="inline-flex h-5 cursor-default items-center rounded bg-gray-100 px-1.5 font-mono text-xs font-bold leading-none text-gray-900 dark:bg-gray-800 dark:text-white">
                      {passenger.ssr}
                      <span className="sr-only">{` ${toHuman.flight.specialServiceRequest(passenger.ssr)}`}</span>
                    </span>
                  </Tooltip>
                )}
              </TableCell>
              <TableCell className="whitespace-nowrap font-mono text-gray-500 dark:text-gray-400">
                {passenger.pnr}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
