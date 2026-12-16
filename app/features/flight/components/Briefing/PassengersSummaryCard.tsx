import React, { useMemo } from "react";
import { LuChevronRight, LuCircleEqual } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import type { CabinClass } from "~/features/cabin-layout/model/cabinLayout.model";
import { CABIN_ORDER } from "~/features/cabin-layout/model/seatAppearance.model";
import { OPENED_FROM_BRIEFING } from "~/features/flight/components/Briefing/BriefingDocumentLink";
import {
  CabinSeatIllustration,
  PassengersIllustration,
  TechnicalSeatsIllustration,
} from "~/features/flight/components/Briefing/PassengersIllustration";
import {
  TINTED_CARD,
  TINTED_FIGURE,
  TINTED_FOOTER,
  TINTED_MUTED,
  TINTED_OPENER,
  TINTED_STILL,
  TINTED_TILE,
  TINTED_TITLE,
} from "~/features/flight/components/Briefing/tintedCard";
import { NewManifestVersionNotice } from "~/features/flight/components/Cabin/NewManifestVersionNotice";
import { type LoadsheetVariant, VariantSwitch } from "~/features/flight/components/FuelAndLoadsheet/VariantSwitch";
import { useLoadsheetVariant } from "~/features/flight/hooks/useLoadsheetVariant";
import { BriefingDocument } from "~/features/flight/model/briefingPhase.model";
import {
  cabinCounts,
  loadChanges,
  passengerLoad,
  supernumeraryLoad,
} from "~/features/flight/model/calculation/passengerInformation.calculation";
import {
  type FlightManifest,
  FlightServiceType,
  type Loadsheet,
  type Loadsheets,
  type ManifestPassenger,
} from "~/features/flight/model/flight.model";
import { occupantsLabel } from "~/features/flight/model/mapper/occupants.mapper";
import type { CabinShare } from "~/features/flight/model/passengerInformation.model";
import { toHuman } from "~/i18n/translate";
import { Container } from "~/shared/ui/Layout/Container";

const UNCHANGED = "No change from the preliminary loadsheet";

const CHANGE_SIZES = {
  lead: { text: "text-sm", icon: "size-4" },
  tile: { text: "text-xs", icon: "size-3.5" },
};

const LEAD_SCENE = "pointer-events-none absolute end-0 bottom-0 hidden h-15 @[20rem]/passengers:block";

const CAPTIONS: Record<LoadsheetVariant, string> = {
  preliminary: "on the preliminary loadsheet",
  final: "on the final loadsheet",
};

type ManifestIssue = Pick<FlightManifest, "flightId" | "revision" | "regeneratedAt">;

type Props = {
  serviceType: FlightServiceType;
  loadsheets: Loadsheets;
  passengers: ManifestPassenger[];
  manifest: ManifestIssue | null;
  href: string;
};

export function PassengersSummaryCard({ serviceType, loadsheets, passengers, manifest, href }: Props) {
  const { variant, loadsheet, choose } = useLoadsheetVariant(loadsheets);
  const { preliminary, final } = loadsheets;
  const hasPreliminary = preliminary !== null;
  const hasFinal = final !== null;

  const cargo = serviceType === FlightServiceType.Cargo;

  const load = useMemo(() => {
    const read = (sheet: Loadsheet | null, latest: boolean) =>
      cargo ? supernumeraryLoad(sheet) : passengerLoad(sheet, latest, passengers);

    if (variant === "preliminary") {
      return read(preliminary, !hasFinal);
    }

    const current = read(final, true);

    return preliminary === null ? current : loadChanges(current, read(preliminary, false));
  }, [cargo, variant, preliminary, final, hasFinal, passengers]);

  const cabinsAboard = useMemo(() => cabinCounts(passengers).map(({ cabin }) => cabin), [passengers]);

  if (cargo && loadsheet === null) {
    return null;
  }

  return (
    <Container padding="spacious" className={twMerge("@container/passengers", TINTED_CARD, cargo && TINTED_STILL)}>
      <div className="flex min-h-7 flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className={TINTED_TITLE}>{occupantsLabel(serviceType)}</h2>
        {(hasPreliminary || hasFinal) && (
          <div className="relative z-10">
            <VariantSwitch
              size="sm"
              value={variant}
              onChange={choose}
              hasPreliminary={hasPreliminary}
              hasFinal={hasFinal}
            />
          </div>
        )}
      </div>

      {manifest !== null && manifest.regeneratedAt !== null && (
        <NewManifestVersionNotice flightId={manifest.flightId} issuedAt={manifest.regeneratedAt} />
      )}

      <div className="relative @[20rem]/passengers:flex @[20rem]/passengers:min-h-17 @[20rem]/passengers:items-center @[20rem]/passengers:pe-30">
        <p className="flex flex-col gap-1.5">
          <span className="flex items-baseline gap-2">
            <span className={twMerge(TINTED_FIGURE, "text-3xl/none")}>{load.passengers}</span>
            {load.change !== null && <Change value={load.change} size="lead" />}
          </span>
          <span className={TINTED_MUTED}>{loadsheet === null ? "on the manifest" : CAPTIONS[variant]}</span>
        </p>
        {load.passengers > 0 &&
          (cargo ? (
            <TechnicalSeatsIllustration seats={load.passengers} className={LEAD_SCENE} />
          ) : (
            <PassengersIllustration travellers={load.passengers} className={LEAD_SCENE} />
          ))}
      </div>

      {!cargo &&
        (load.cabins.length > 0 ? (
          <ul aria-label="Passengers by cabin" className="grid grid-cols-2 gap-3">
            {load.cabins.map((cabin) => (
              <CabinTile key={cabin.cabin} cabin={cabin} />
            ))}
          </ul>
        ) : (
          load.passengers > 0 && <NoCabinSplit cabins={cabinsAboard.length > 0 ? cabinsAboard : CABIN_ORDER} />
        ))}

      {!cargo && (
        <div className={TINTED_FOOTER}>
          {manifest !== null && (
            <span className={twMerge(TINTED_MUTED, "min-w-0 truncate")}>
              Manifest revision{" "}
              <span className="font-mono font-semibold text-gray-900 dark:text-white">{manifest.revision}</span>
            </span>
          )}
          <Link
            to={href}
            state={OPENED_FROM_BRIEFING}
            data-briefing-document={BriefingDocument.Pil}
            className={TINTED_OPENER}
          >
            Passenger list
            <LuChevronRight aria-hidden={true} className="size-3.5" />
          </Link>
        </div>
      )}
    </Container>
  );
}

type CabinTileProps = {
  cabin: CabinShare;
};

function CabinTile({ cabin }: CabinTileProps) {
  return (
    <li
      className={twMerge(
        TINTED_TILE,
        "grid grid-cols-[minmax(0,1fr)_auto] gap-x-1.5 gap-y-1 px-3 py-2.5 odd:last:col-span-2",
      )}
    >
      <span className={TINTED_MUTED}>{toHuman.cabinLayout.cabinClass(cabin.cabin)}</span>
      <span className="row-start-2 flex min-w-0 flex-wrap items-baseline gap-x-2 self-end">
        <span className="flex items-baseline gap-1">
          <span className={twMerge(TINTED_FIGURE, "text-base")}>{cabin.count}</span>
          {cabin.change !== null && <Change value={cabin.change} size="tile" />}
        </span>
        <span className="font-mono text-xs tabular-nums text-gray-500 dark:text-gray-400">{`${cabin.share}%`}</span>
      </span>
      <CabinSeatIllustration cabin={cabin.cabin} className="col-start-2 row-span-2 row-start-1 h-8.5 w-auto self-end" />
    </li>
  );
}

type NoCabinSplitProps = {
  cabins: CabinClass[];
};

function NoCabinSplit({ cabins }: NoCabinSplitProps) {
  return (
    <div
      className={twMerge(
        "flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-gray-300 bg-white/40 px-4 py-5 text-center dark:border-gray-700 dark:bg-gray-900/30",
        cabins.length > 2 && "min-h-36",
      )}
    >
      <span className="flex items-end justify-center gap-4 opacity-60">
        {cabins.map((cabin) => (
          <CabinSeatIllustration key={cabin} cabin={cabin} className="h-8.5 w-auto" />
        ))}
      </span>
      <p className={TINTED_MUTED}>No cabin split on this loadsheet.</p>
    </div>
  );
}

type ChangeProps = {
  value: number;
  size: keyof typeof CHANGE_SIZES;
};

function Change({ value, size }: ChangeProps) {
  const { text, icon } = CHANGE_SIZES[size];

  if (value === 0) {
    return (
      <span title={UNCHANGED} className="inline-flex self-center text-gray-300 dark:text-gray-600">
        <LuCircleEqual aria-hidden={true} className={icon} />
        <span className="sr-only">{UNCHANGED}</span>
      </span>
    );
  }

  const more = value > 0;
  const amount = Math.abs(value);

  return (
    <span
      className={twMerge(
        "font-mono font-semibold tabular-nums",
        text,
        more ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400",
      )}
    >
      <span aria-hidden={true}>{`${more ? "+" : "−"}${amount}`}</span>
      <span className="sr-only">{`${amount} ${more ? "more" : "fewer"} than the preliminary loadsheet`}</span>
    </span>
  );
}
