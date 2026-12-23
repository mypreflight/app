import React from "react";
import { twMerge } from "tailwind-merge";
import { formatTons } from "~/features/flight/components/FuelAndLoadsheet/BuildUpLine";
import { LoadsheetChange } from "~/features/flight/components/FuelAndLoadsheet/LoadsheetChange";
import type { LoadsheetVariant } from "~/features/flight/components/FuelAndLoadsheet/VariantSwitch";
import { LoadsheetIssuer } from "~/features/flight/model/loadsheets.model";
import { isSameUtcDay } from "~/shared/lib/date";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { TINTED_FIGURE, TINTED_MUTED } from "~/shared/ui/Layout/tintedCardLayout";

const ISSUED: Record<LoadsheetVariant, string> = {
  preliminary: "Plan issued",
  final: "Final issued",
};

const ISSUED_BY: Record<LoadsheetIssuer, string> = {
  [LoadsheetIssuer.Operations]: "by Operations",
  [LoadsheetIssuer.Pilot]: "by the pilot",
};

const CONFIRMED_BY: Record<LoadsheetIssuer, string> = {
  [LoadsheetIssuer.Operations]: "by SimBrief, confirmed with Operations",
  [LoadsheetIssuer.Pilot]: "by SimBrief, confirmed by the pilot",
};

function issuedBy(issuer: LoadsheetIssuer | null, fromSimbrief: boolean): string | null {
  if (!fromSimbrief) {
    return issuer === null ? null : ISSUED_BY[issuer];
  }

  return issuer === null ? "by SimBrief" : CONFIRMED_BY[issuer];
}

type FigureProps = {
  value: string;
  unit: string;
  className?: string;
  unitClassName?: string;
};

export function FuelFigure({ value, unit, className, unitClassName }: FigureProps) {
  return (
    <span className={twMerge(TINTED_FIGURE, className)}>
      {value}
      <span className={twMerge("text-xs font-normal text-gray-500 dark:text-gray-400", unitClassName)}>{unit}</span>
    </span>
  );
}

type BlockFuelChangeProps = {
  value: number;
};

export function BlockFuelChange({ value }: BlockFuelChangeProps) {
  return <LoadsheetChange value={value} format={formatTons} unit="t" />;
}

type IssuedProps = {
  variant: LoadsheetVariant;
  at: Date;
  issuer?: LoadsheetIssuer | null;
  fromSimbrief?: boolean;
  className?: string;
};

type IssuedTimeProps = {
  at: Date;
};

function IssuedTime({ at }: IssuedTimeProps) {
  return (
    <span className="font-bold text-gray-900 dark:text-white">
      {!isSameUtcDay(at, new Date()) && (
        <>
          <FormattedIcaoDate date={at} />{" "}
        </>
      )}
      <FormattedIcaoTime date={at} />
    </span>
  );
}

export function LoadsheetIssued({ variant, at, issuer = null, fromSimbrief = false, className }: IssuedProps) {
  const by = issuedBy(issuer, fromSimbrief);

  return (
    <span className={twMerge(TINTED_MUTED, className)}>
      {ISSUED[variant]} <IssuedTime at={at} />
      {by !== null && ` ${by}`}
    </span>
  );
}

type LoadsheetRevisionIssuedProps = {
  revision: number;
  at: Date;
  issuer?: LoadsheetIssuer | null;
  className?: string;
};

export function LoadsheetRevisionIssued({ revision, at, issuer = null, className }: LoadsheetRevisionIssuedProps) {
  return (
    <span className={twMerge(TINTED_MUTED, className)}>
      Rev {revision}, issued on <IssuedTime at={at} />
      {issuer !== null && ` ${ISSUED_BY[issuer]}`}
    </span>
  );
}
