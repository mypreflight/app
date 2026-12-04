import { Badge, Table, TableBody, TableCell, TableHead, TableHeadCell, TableRow } from "flowbite-react";
import React, { useMemo, useState } from "react";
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
import { StatBlock } from "~/shared/ui/Display/StatBlock";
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
  const redrawnRevision = newerSeatMapRevision(manifest, seatMap);

  return (
    <div className="flex flex-col gap-3 md:h-full">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {cabins.map(({ cabin, count }) => (
          <StatBlock key={cabin} label={toHuman.cabinLayout.cabinClass(cabin)} value={count} />
        ))}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        {counts.length > 0 && (
          <fieldset className="m-0 flex min-w-0 flex-1 flex-wrap gap-1.5 border-0 p-0">
            <legend className="sr-only">Show requests</legend>
            <FilterChoice
              label="All"
              count={passengers.length}
              isSelected={request === null}
              onSelect={() => onRequestChange(null)}
            />
            {counts.map(({ request: code, count }) => (
              <FilterChoice
                key={code}
                label={code}
                count={count}
                isSelected={request === code}
                onSelect={() => onRequestChange(request === code ? null : code)}
              />
            ))}
          </fieldset>
        )}
        <div className="ms-auto shrink-0">
          <SegmentedControl ariaLabel="Show passengers" value={view} onChange={setView} options={VIEWS} />
        </div>
      </div>

      {view === "list" ? (
        <PassengerTable passengers={shown} />
      ) : (
        <div className="md:min-h-0 md:flex-1 md:overflow-y-auto">
          <CabinOccupancyPanel
            manifest={manifest}
            seatMap={redrawnRevision === null ? seatMap : null}
            mismatch={mismatch}
            redrawnRevision={redrawnRevision}
            request={request}
          />
        </div>
      )}
    </div>
  );
}

function PassengerTable({ passengers }: { passengers: ManifestPassenger[] }) {
  return (
    <div className="overflow-auto rounded-xl border border-gray-200 md:min-h-0 md:flex-1 dark:border-gray-700">
      <Table theme={tableTheme}>
        <TableHead>
          <TableRow>
            <TableHeadCell>Seat</TableHeadCell>
            <TableHeadCell>Passenger</TableHeadCell>
            <TableHeadCell>Cabin</TableHeadCell>
            <TableHeadCell>Request</TableHeadCell>
            <TableHeadCell>Booking</TableHeadCell>
          </TableRow>
        </TableHead>
        <TableBody className="divide-y">
          {passengers.map((passenger) => (
            <TableRow key={`${passenger.deck}-${passenger.designator}`}>
              <TableCell className="whitespace-nowrap">
                <span className="font-mono font-bold text-gray-900 dark:text-white">{passenger.designator}</span>
                {passenger.deck === Deck.Upper && (
                  <span className="ms-1.5 text-xs text-gray-500 dark:text-gray-400">upper deck</span>
                )}
              </TableCell>
              <TableCell className="whitespace-nowrap font-medium text-gray-900 dark:text-white">
                {passenger.name}
                {passenger.status === PassengerStatus.NoShow && (
                  <Badge color="warning" size="xs" className="ms-2 align-middle">
                    No-show
                  </Badge>
                )}
              </TableCell>
              <TableCell className="whitespace-nowrap">{toHuman.cabinLayout.cabinClass(passenger.cabin)}</TableCell>
              <TableCell className="min-w-44 whitespace-normal">
                {passenger.ssr === null ? (
                  <span className="text-gray-500 dark:text-gray-400">—</span>
                ) : (
                  <span className="flex items-baseline gap-1.5">
                    <span className="shrink-0 rounded bg-gray-100 px-1.5 py-0.5 font-mono text-xs font-bold text-gray-900 dark:bg-gray-800 dark:text-white">
                      {passenger.ssr}
                    </span>
                    <span className="text-gray-600 dark:text-gray-300">
                      {toHuman.flight.specialServiceRequest(passenger.ssr)}
                    </span>
                  </span>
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
