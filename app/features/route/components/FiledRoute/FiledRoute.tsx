import React from "react";
import { FaArrowDown, FaArrowUp, FaPlaneArrival, FaPlaneDeparture } from "react-icons/fa6";
import type { IconType } from "react-icons/lib";
import { twMerge } from "tailwind-merge";
import {
  type RouteClearance,
  type RouteFigure,
  RouteLevelStep,
  RouteProcedure,
  type RouteToken,
  RouteTokenKind,
} from "~/features/route/model/filedRoute.model";
import { describeClearance, describeOceanicTrack } from "~/features/route/model/mapper/filedRoute.mapper";
import { ALTITUDE_MARK } from "~/shared/ui/Display/FormattedAltitude";

const PROCEDURE_LABEL: Record<RouteProcedure, string> = {
  [RouteProcedure.Sid]: "SID",
  [RouteProcedure.Star]: "STAR",
};

const STEP_ICON: Record<RouteLevelStep, IconType> = {
  [RouteLevelStep.Climb]: FaArrowUp,
  [RouteLevelStep.Descent]: FaArrowDown,
};

type FigureProps = {
  figure: RouteFigure;
};

function Figure({ figure }: FigureProps) {
  return (
    <span className="font-mono text-sm font-bold tabular-nums text-gray-700 dark:text-gray-200">
      {figure.prefix !== undefined && <span className={ALTITUDE_MARK}>{figure.prefix}</span>}
      {figure.value}
      {figure.unit !== null && <span className={twMerge(ALTITUDE_MARK, "ms-px")}>{figure.unit}</span>}
    </span>
  );
}

type ClearanceTagProps = {
  clearance: RouteClearance;
};

function ClearanceTag({ clearance }: ClearanceTagProps) {
  const Step = clearance.step === null ? null : STEP_ICON[clearance.step];
  const described = describeClearance(clearance);

  return (
    <span
      title={described}
      className="inline-flex items-center gap-1.5 rounded-md border border-gray-200 bg-gray-50 px-1.5 py-0.5 dark:border-gray-700 dark:bg-gray-800"
    >
      {Step !== null && <Step className="size-2.5 shrink-0 text-indigo-500 dark:text-indigo-400" aria-hidden={true} />}
      {clearance.speed !== null && <Figure figure={clearance.speed} />}
      {clearance.speed !== null && clearance.level !== null && (
        <span className="h-3 w-px bg-gray-200 dark:bg-gray-700" aria-hidden={true} />
      )}
      {clearance.level !== null && <Figure figure={clearance.level} />}
    </span>
  );
}

type AirportProps = {
  text: string;
  runway: string | null;
  isDestination: boolean;
  isSelected: boolean;
};

function AirportAnchor({ text, runway, isDestination, isSelected }: AirportProps) {
  const Icon = isDestination ? FaPlaneArrival : FaPlaneDeparture;

  return (
    <span
      className={twMerge(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-1 font-mono text-sm font-bold tracking-wide transition-colors",
        isSelected
          ? "bg-indigo-600 text-white dark:bg-indigo-500 dark:text-white"
          : "bg-gray-900 text-white dark:bg-gray-100 dark:text-gray-900",
      )}
    >
      <Icon className="size-3 shrink-0 opacity-60" aria-hidden={true} />
      {text}
      {runway !== null && (
        <>
          <span className="font-normal opacity-40" aria-hidden={true}>
            |
          </span>
          <span className="font-bold opacity-80">RW{runway}</span>
        </>
      )}
    </span>
  );
}

type ProcedureTagProps = {
  text: string;
  procedure: RouteProcedure;
};

function ProcedureTag({ text, procedure }: ProcedureTagProps) {
  return (
    <span className="inline-flex items-baseline gap-1.5 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 dark:border-indigo-500/40 dark:bg-indigo-500/10">
      <span className="font-mono text-sm font-bold text-indigo-700 dark:text-indigo-300">{text}</span>
      <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
        {PROCEDURE_LABEL[procedure]}
      </span>
    </span>
  );
}

type WaypointProps = {
  text: string;
  isSelected: boolean;
};

function Waypoint({ text, isSelected }: WaypointProps) {
  return (
    <span
      className={twMerge(
        "rounded px-1 py-0.5 font-mono text-sm font-bold transition-colors",
        isSelected
          ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-200"
          : "text-gray-900 dark:text-white",
      )}
    >
      {text}
    </span>
  );
}

type AirwayProps = {
  text: string;
};

function Airway({ text }: AirwayProps) {
  return <span className="font-mono text-xs tracking-wide text-gray-500 dark:text-gray-400">{text}</span>;
}

type OceanicProps = {
  designator: string | null;
  segment: RouteToken[];
  selectedOrdinal: number | null;
  onSelect?: (ordinal: number) => void;
};

function OceanicTrackSegment({ designator, segment, selectedOrdinal, onSelect }: OceanicProps) {
  const described = describeOceanicTrack(designator);

  return (
    <div
      title={described}
      className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-lg border border-dashed border-gray-300 bg-gray-100 px-2 py-1 dark:border-gray-600 dark:bg-gray-800"
    >
      <span className="inline-flex items-baseline gap-1.5">
        {designator !== null && (
          <span className="font-mono text-sm font-bold text-gray-900 dark:text-white">{designator}</span>
        )}
        <span className="text-xs font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400">
          {designator === null ? "Oceanic" : "Track"}
        </span>
      </span>

      {segment.length > 0 && (
        <>
          <span className="h-4 w-px bg-gray-300 dark:bg-gray-600" aria-hidden={true} />
          <TokenList
            tokens={segment}
            label={described}
            className="inline-flex max-w-full flex-wrap items-center gap-x-2 gap-y-1"
            selectedOrdinal={selectedOrdinal}
            onSelect={onSelect}
          />
        </>
      )}
    </div>
  );
}

type TokenViewProps = {
  token: RouteToken;
  selectedOrdinal: number | null;
  onSelect?: (ordinal: number) => void;
};

function TokenView({ token, selectedOrdinal, onSelect }: TokenViewProps) {
  switch (token.kind) {
    case RouteTokenKind.Airport:
      return (
        <AirportAnchor
          text={token.text}
          runway={token.runway}
          isDestination={token.isDestination}
          isSelected={token.ordinal !== null && token.ordinal === selectedOrdinal}
        />
      );
    case RouteTokenKind.Procedure:
      return <ProcedureTag text={token.text} procedure={token.procedure} />;
    case RouteTokenKind.Waypoint:
      return (
        <>
          <Waypoint text={token.text} isSelected={token.ordinal !== null && token.ordinal === selectedOrdinal} />
          {token.clearance !== null && <ClearanceTag clearance={token.clearance} />}
        </>
      );
    case RouteTokenKind.Airway:
      return <Airway text={token.text} />;
    case RouteTokenKind.Clearance:
      return <ClearanceTag clearance={token.clearance} />;
    case RouteTokenKind.OceanicTrack:
      return (
        <OceanicTrackSegment
          designator={token.designator}
          segment={token.segment}
          selectedOrdinal={selectedOrdinal}
          onSelect={onSelect}
        />
      );
  }
}

function ordinalOf(token: RouteToken): number | null {
  return token.kind === RouteTokenKind.Airport || token.kind === RouteTokenKind.Waypoint ? token.ordinal : null;
}

type ListProps = {
  tokens: RouteToken[];
  label: string;
  className: string;
  selectedOrdinal: number | null;
  onSelect?: (ordinal: number) => void;
  trailing?: React.ReactNode;
};

function TokenList({ tokens, label, className, selectedOrdinal, onSelect, trailing }: ListProps) {
  return (
    <ol aria-label={label} className={className}>
      {tokens.map((token) => {
        const ordinal = onSelect === undefined ? null : ordinalOf(token);
        const select = ordinal === null || onSelect === undefined ? undefined : () => onSelect(ordinal);

        return (
          <li
            key={token.id}
            onMouseEnter={select}
            className={twMerge("inline-flex max-w-full items-center gap-1.5", select !== undefined && "cursor-pointer")}
          >
            <TokenView token={token} selectedOrdinal={selectedOrdinal} onSelect={onSelect} />
          </li>
        );
      })}
      {trailing !== undefined && <li className="ms-auto inline-flex items-center">{trailing}</li>}
    </ol>
  );
}

type Props = {
  tokens: RouteToken[];
  selectedOrdinal: number | null;
  onSelect?: (ordinal: number) => void;
  trailing?: React.ReactNode;
};

export function FiledRoute({ tokens, selectedOrdinal, onSelect, trailing }: Props) {
  return (
    <TokenList
      tokens={tokens}
      label="Filed route"
      className="flex flex-wrap items-center gap-x-2 gap-y-2"
      selectedOrdinal={selectedOrdinal}
      onSelect={onSelect}
      trailing={trailing}
    />
  );
}
