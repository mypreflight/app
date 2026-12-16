import React from "react";
import { LuCircleEqual } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { TINTED_FIGURE, TINTED_MUTED } from "~/features/flight/components/Briefing/tintedCard";
import { formatTons } from "~/features/flight/components/FuelAndLoadsheet/BuildUpLine";
import type { LoadsheetVariant } from "~/features/flight/components/FuelAndLoadsheet/VariantSwitch";
import { LoadsheetIssuer } from "~/features/flight/model/loadsheets.model";
import { isSameUtcDay } from "~/shared/lib/date";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";

const UNCHANGED = "No change from the preliminary loadsheet";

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
  if (value === 0) {
    return (
      <span title={UNCHANGED} className="inline-flex self-center text-gray-300 dark:text-gray-600">
        <LuCircleEqual aria-hidden={true} className="size-4" />
        <span className="sr-only">{UNCHANGED}</span>
      </span>
    );
  }

  const more = value > 0;
  const amount = formatTons(Math.abs(value));

  return (
    <span
      className={twMerge(
        "font-mono text-sm font-semibold tabular-nums",
        more ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400",
      )}
    >
      <span aria-hidden={true}>{`${more ? "+" : "−"}${amount}`}</span>
      <span className="sr-only">{`${amount} t ${more ? "more" : "less"} than the preliminary loadsheet`}</span>
    </span>
  );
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
