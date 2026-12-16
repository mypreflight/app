import {
  Badge,
  Select,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
  Tooltip,
} from "flowbite-react";
import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { twMerge } from "tailwind-merge";
import { type CabinSeatMap, Deck } from "~/features/cabin-layout/model/cabinLayout.model";
import { seatKey } from "~/features/cabin-layout/model/calculation/seatIndex.calculation";
import { CABIN_SHORT_LABELS } from "~/features/cabin-layout/model/seatAppearance.model";
import type { SeatAddress } from "~/features/cabin-layout/model/seatIndex.model";
import { CabinOccupancyPanel } from "~/features/flight/components/Cabin/CabinOccupancyPanel";
import { NewManifestVersionNotice } from "~/features/flight/components/Cabin/NewManifestVersionNotice";
import { SegmentedControl } from "~/features/flight/components/Map/Element/SegmentedControl";
import { newerSeatMapRevision } from "~/features/flight/model/calculation/manifest.calculation";
import {
  bySeat,
  cabinCounts,
  findSpecialServiceRequest,
  requestCounts,
  requestedServices,
} from "~/features/flight/model/calculation/passengerInformation.calculation";
import {
  type FlightManifest,
  type ManifestPassenger,
  PassengerStatus,
  type SpecialServiceRequest,
} from "~/features/flight/model/flight.model";
import type { LayoutMismatch } from "~/features/flight/model/manifest.model";
import { toHuman } from "~/i18n/translate";
import { useElementSize } from "~/shared/hooks/useElementSize";

type PilView = "list" | "seat-map";

type PointedSeat = {
  seat: SeatAddress;
  from: "list" | "drawing";
};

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

const SIDE_BY_SIDE_PX = 896;

const tableTheme = {
  root: {
    base: "w-auto",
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

function sameSeat(left: SeatAddress, right: SeatAddress): boolean {
  return left.deck === right.deck && left.designator === right.designator;
}

export function PassengerInformationList({ manifest, seatMap, mismatch, request, onRequestChange }: Props) {
  const [view, setView] = useState<PilView>("list");
  const [pointed, setPointed] = useState<PointedSeat | null>(null);
  const { ref, width } = useElementSize<HTMLDivElement>();
  const requestId = useId();
  const passengers = manifest.passengers;
  const seated = useMemo(() => bySeat(passengers), [passengers]);
  const services = useMemo(() => requestedServices(passengers), [passengers]);
  const counts = useMemo(() => requestCounts(services), [services]);
  const cabins = useMemo(() => cabinCounts(passengers), [passengers]);
  const shown = request === null ? seated : services.filter((service) => service.ssr === request);
  const noShows = passengers.filter((passenger) => passenger.status === PassengerStatus.NoShow).length;
  const redrawnRevision = newerSeatMapRevision(manifest, seatMap);
  const sideBySide = width >= SIDE_BY_SIDE_PX;
  const options =
    request === null || counts.some((entry) => entry.request === request) ? counts : [...counts, { request, count: 0 }];

  const pointFromList = useCallback((seat: SeatAddress | null) => point(setPointed, seat, "list"), []);
  const pointFromDrawing = useCallback((seat: SeatAddress | null) => point(setPointed, seat, "drawing"), []);

  const breakdown = [
    ...cabins.map(({ cabin, count }) => ({ key: cabin, label: toHuman.cabinLayout.cabinClass(cabin), count })),
    ...(noShows > 0 ? [{ key: "no-show", label: noShows === 1 ? "No-show" : "No-shows", count: noShows }] : []),
  ];

  return (
    <div ref={ref} className="flex flex-col gap-4 md:h-full">
      {manifest.regeneratedAt !== null && (
        <NewManifestVersionNotice flightId={manifest.flightId} issuedAt={manifest.regeneratedAt} />
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 grow basis-72 items-start justify-between gap-3">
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
          {!sideBySide && (
            <div className="shrink-0">
              <SegmentedControl ariaLabel="Show passengers" value={view} onChange={setView} options={VIEWS} />
            </div>
          )}
        </div>

        {options.length > 0 && (
          <div className="flex items-center gap-2">
            <label
              htmlFor={requestId}
              className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400"
            >
              Request
            </label>
            <Select
              id={requestId}
              sizing="sm"
              className="[&_select]:pe-9"
              value={request ?? ""}
              onChange={(event) => onRequestChange(findSpecialServiceRequest(event.target.value))}
            >
              <option value="">All passengers</option>
              {options.map(({ request: code, count }) => (
                <option key={code} value={code}>
                  {`${code} · ${toHuman.flight.specialServiceRequest(code)} (${count})`}
                </option>
              ))}
            </Select>
          </div>
        )}
      </div>

      <div className={twMerge("flex flex-col gap-4 md:min-h-0", sideBySide && "flex-row items-start")}>
        <div
          className={twMerge(
            "md:min-h-0 md:overflow-y-auto",
            sideBySide && "max-h-full w-80 shrink-0",
            !sideBySide && view !== "seat-map" && "hidden",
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
            highlighted={sideBySide ? (pointed?.seat ?? null) : null}
            revealHighlighted={pointed?.from === "list"}
            onSeatHover={sideBySide ? pointFromDrawing : undefined}
          />
        </div>
        <PassengerTable
          passengers={shown}
          sideBySide={sideBySide}
          highlighted={sideBySide ? (pointed?.seat ?? null) : null}
          revealHighlighted={pointed?.from === "drawing"}
          onHover={pointFromList}
          className={!sideBySide && view !== "list" ? "hidden" : undefined}
        />
      </div>
    </div>
  );
}

function point(
  setPointed: React.Dispatch<React.SetStateAction<PointedSeat | null>>,
  seat: SeatAddress | null,
  from: PointedSeat["from"],
) {
  setPointed((current) => {
    if (seat === null) {
      return current === null || current.from !== from ? current : null;
    }
    if (current !== null && current.from === from && sameSeat(current.seat, seat)) {
      return current;
    }
    return { seat, from };
  });
}

function showFullNameWhenCut(event: React.PointerEvent<HTMLSpanElement>) {
  const name = event.currentTarget;
  name.title = name.scrollWidth > name.clientWidth ? (name.textContent ?? "") : "";
}

type TableProps = {
  passengers: ManifestPassenger[];
  sideBySide: boolean;
  highlighted: SeatAddress | null;
  revealHighlighted: boolean;
  onHover: (seat: SeatAddress | null) => void;
  className?: string;
};

function PassengerTable({ passengers, sideBySide, highlighted, revealHighlighted, onHover, className }: TableProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const highlightedKey = highlighted === null ? null : seatKey(highlighted.deck, highlighted.designator);
  const byKey = useMemo(
    () => new Map(passengers.map((passenger) => [seatKey(passenger.deck, passenger.designator), passenger])),
    [passengers],
  );

  useEffect(() => {
    if (!revealHighlighted || highlightedKey === null) {
      return;
    }
    boxRef.current
      ?.querySelector<HTMLElement>(`[data-seat-key="${CSS.escape(highlightedKey)}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [highlightedKey, revealHighlighted]);

  function hoverRow(event: React.PointerEvent<HTMLDivElement>) {
    const row = (event.target as HTMLElement).closest<HTMLElement>("[data-seat-key]");
    const passenger = row === null ? undefined : byKey.get(row.dataset.seatKey ?? "");
    onHover(passenger === undefined ? null : { deck: passenger.deck, designator: passenger.designator });
  }

  return (
    <div
      ref={boxRef}
      onPointerOver={hoverRow}
      onPointerLeave={() => onHover(null)}
      className={twMerge(
        "w-fit max-w-full overflow-auto rounded-xl border border-gray-200 md:min-h-0 dark:border-gray-700",
        sideBySide && "max-h-full min-w-0 flex-1",
        className,
      )}
    >
      <Table theme={tableTheme} className={sideBySide ? "w-full" : undefined}>
        <TableHead>
          <TableRow>
            <TableHeadCell>Seat</TableHeadCell>
            <TableHeadCell>Passenger</TableHeadCell>
            <TableHeadCell>Request</TableHeadCell>
            <TableHeadCell>PNR</TableHeadCell>
          </TableRow>
        </TableHead>
        <TableBody className="divide-y">
          {passengers.map((passenger) => {
            const key = seatKey(passenger.deck, passenger.designator);
            return (
              <PassengerRow key={key} seatKey={key} passenger={passenger} isHighlighted={key === highlightedKey} />
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

type PassengerRowProps = {
  seatKey: string;
  passenger: ManifestPassenger;
  isHighlighted: boolean;
};

const PassengerRow = React.memo(function PassengerRow({ seatKey: key, passenger, isHighlighted }: PassengerRowProps) {
  return (
    <TableRow
      data-seat-key={key}
      data-highlighted={isHighlighted || undefined}
      className="scroll-mt-9 data-highlighted:bg-gray-100 dark:data-highlighted:bg-gray-800"
    >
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
      <TableCell className="whitespace-nowrap font-mono text-gray-500 dark:text-gray-400">{passenger.pnr}</TableCell>
    </TableRow>
  );
});
