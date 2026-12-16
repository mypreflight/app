import React, { useId } from "react";
import { twMerge } from "tailwind-merge";

const CLAY = [
  "[--clay-hi:var(--color-gray-100)] [--clay-mid:var(--color-gray-200)] [--clay-low:var(--color-gray-300)]",
  "[--jacket-hi:var(--color-gray-500)] [--jacket-low:var(--color-gray-600)]",
  "[--back-hi:var(--color-gray-400)] [--back-low:var(--color-gray-500)]",
  "[--ink:var(--color-gray-700)] [--ink-hi:var(--color-gray-600)] [--stripe:var(--color-gray-200)]",
  "dark:[--clay-hi:var(--color-gray-500)] dark:[--clay-mid:var(--color-gray-600)] dark:[--clay-low:var(--color-gray-700)]",
  "dark:[--jacket-hi:var(--color-gray-600)] dark:[--jacket-low:var(--color-gray-700)]",
  "dark:[--back-hi:var(--color-gray-700)] dark:[--back-low:var(--color-gray-800)]",
  "dark:[--ink:var(--color-gray-950)] dark:[--ink-hi:var(--color-gray-800)] dark:[--stripe:var(--color-gray-400)]",
  "[--plate:color-mix(in_oklab,var(--color-indigo-100)_80%,transparent)]",
  "dark:[--plate:color-mix(in_oklab,var(--color-indigo-900)_45%,transparent)]",
].join(" ");

const BASELINE = 140;
const TOP = 46;
const SPREAD = 28;
const BACK_SCALE = 0.84;
const HALF_WIDTH = 46;
const STRIPES = [5, 2.6, 0.2];
const PLATE_TOP = 94;
const PLATE_RADIUS = 18;
const PLATE_PAD = 10;

type Kind = "captain" | "officer" | "attendant";

type Figure = {
  kind: Kind;
  x: number;
  front: boolean;
};

type Paint = {
  head: string;
  neck: string;
  shirt: string;
  jacket: string;
  ink: string;
};

const JACKET = "M-46 4C-46-20-40-33-22-37C-14-39-8-40 0-40C8-40 14-39 22-37C40-33 46-20 46 4Z";
const CROWN = "M-17-73C-21-79-22-86-13-89C-6-91 6-91 13-89C22-86 21-79 17-73Z";
const BAND = "M-17.5-74.5H17.5V-69C10-67.5-10-67.5-17.5-69Z";
const BRIM = "M-17.5-69C-10-67.5 10-67.5 17.5-69C14-63.5-14-63.5-17.5-69Z";

function figures(firstOfficer: boolean, cabin: boolean): Figure[] {
  const captain: Figure = { kind: "captain", x: 0, front: true };

  if (firstOfficer && cabin) {
    return [{ kind: "attendant", x: -SPREAD, front: false }, { kind: "officer", x: SPREAD, front: false }, captain];
  }

  if (firstOfficer) {
    return [
      { kind: "officer", x: SPREAD / 2, front: false },
      { ...captain, x: -SPREAD / 2 },
    ];
  }

  if (cabin) {
    return [
      { kind: "attendant", x: -SPREAD / 2, front: false },
      { ...captain, x: SPREAD / 2 },
    ];
  }

  return [captain];
}

function placement(figure: Figure): string {
  return `translate(${figure.x} ${BASELINE}) scale(${figure.front ? 1 : BACK_SCALE})`;
}

type ShoulderBoardProps = {
  stripes: number;
};

function ShoulderBoard({ stripes }: ShoulderBoardProps) {
  return (
    <g transform="translate(26 -32.4) rotate(20)">
      <rect x={-7.5} y={-2.5} width={15} height={5} rx={1.5} fill="var(--ink)" />
      {STRIPES.slice(0, stripes).map((x) => (
        <rect key={x} x={x} y={-2.5} width={1.1} height={5} fill="var(--stripe)" />
      ))}
    </g>
  );
}

type PilotCapProps = {
  paint: Paint;
};

function PilotCap({ paint }: PilotCapProps) {
  return (
    <>
      <path d={CROWN} fill={paint.head} />
      <path d={BAND} fill={paint.ink} />
      <path d={BRIM} fill="var(--ink)" />
      <circle cx={0} cy={-79.5} r={2.4} fill="var(--clay-mid)" stroke="var(--ink-hi)" strokeWidth={0.9} />
      <path
        d="M-2.6-80Q-7-81-10.5-83M2.6-80Q7-81 10.5-83"
        fill="none"
        stroke="var(--ink-hi)"
        strokeWidth={1.3}
        strokeLinecap="round"
      />
    </>
  );
}

type AttendantHairProps = {
  paint: Paint;
};

function AttendantHair({ paint }: AttendantHairProps) {
  return (
    <>
      <path
        d="M-16.6-61C-18.2-77-7-82 1-81.5C11-81 18-74 16.8-62C14.5-69.5 8-72.5 0.5-72C-6.5-71.5-12.5-67.5-16.6-61Z"
        fill={paint.ink}
      />
      <g transform="translate(5 -80.5) rotate(-12)">
        <rect x={-9} y={-4.5} width={18} height={7} rx={3} fill={paint.ink} />
        <rect x={-9} y={0.6} width={18} height={1.4} fill="var(--ink-hi)" />
      </g>
    </>
  );
}

type BustProps = {
  kind: Kind;
  paint: Paint;
};

function Bust({ kind, paint }: BustProps) {
  const pilot = kind !== "attendant";

  return (
    <>
      <path d={JACKET} fill={paint.jacket} />
      <path d="M-10-40H10L0-14Z" fill={paint.shirt} />
      <path d="M-10-40L0-14L10-40" fill="none" stroke="var(--ink)" strokeOpacity={0.35} strokeWidth={0.8} />
      {pilot ? (
        <>
          <path d="M-2.8-38.5H2.8L2.2-35H-2.2Z" fill="var(--ink)" />
          <path d="M-2.2-35H2.2L3.2-22L0-18L-3.2-22Z" fill="var(--ink)" />
          <ShoulderBoard stripes={kind === "captain" ? 3 : 2} />
          <g transform="scale(-1 1)">
            <ShoulderBoard stripes={kind === "captain" ? 3 : 2} />
          </g>
        </>
      ) : (
        <path d="M3-38L12-29L8-27ZM3-38L13-34L13.5-38Z" fill={paint.shirt} stroke="var(--clay-low)" strokeWidth={0.6} />
      )}
      <path d="M-7-50V-39C-4-36.5 4-36.5 7-39V-50Z" fill={paint.neck} />
      {pilot ? (
        <>
          <ellipse cx={-16.2} cy={-60} rx={3.2} ry={4.6} fill={paint.head} />
          <ellipse cx={16.2} cy={-60} rx={3.2} ry={4.6} fill={paint.head} />
        </>
      ) : (
        <ellipse cx={0} cy={-63} rx={18.5} ry={19} fill={paint.ink} />
      )}
      <ellipse cx={0} cy={-62} rx={16} ry={17.5} fill={paint.head} />
      {!pilot && (
        <path
          d="M-6-38.6C-3-37 3-37 6-38.6L5.4-36C2.5-37.3-2.5-37.3-5.4-36Z"
          fill={paint.shirt}
          stroke="var(--clay-low)"
          strokeWidth={0.6}
        />
      )}
      {pilot ? <PilotCap paint={paint} /> : <AttendantHair paint={paint} />}
    </>
  );
}

function CaptainSilhouette() {
  return (
    <g fill="black" stroke="black" strokeWidth={3.5} strokeLinejoin="round">
      <path d={JACKET} />
      <ellipse cx={-16.2} cy={-60} rx={3.2} ry={4.6} />
      <ellipse cx={16.2} cy={-60} rx={3.2} ry={4.6} />
      <ellipse cx={0} cy={-62} rx={16} ry={17.5} />
      <path d={CROWN} />
      <path d={BRIM} />
    </g>
  );
}

function paintFor(ids: Record<string, string>, front: boolean): Paint {
  return {
    head: `url(#${ids.head})`,
    neck: "var(--clay-low)",
    shirt: `url(#${ids.shirt})`,
    jacket: `url(#${front ? ids.jacket : ids.backJacket})`,
    ink: `url(#${ids.ink})`,
  };
}

type Props = {
  firstOfficer: boolean;
  cabin: boolean;
  className?: string;
};

export function CrewIllustration({ firstOfficer, cabin, className }: Props) {
  const base = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ids = {
    head: `${base}-head`,
    shirt: `${base}-shirt`,
    jacket: `${base}-jacket`,
    backJacket: `${base}-back-jacket`,
    ink: `${base}-ink`,
    plate: `${base}-plate`,
    gap: `${base}-gap`,
  };

  const cast = figures(firstOfficer, cabin);
  const front = cast.filter((figure) => figure.front);
  const back = cast.filter((figure) => !figure.front);
  const left = Math.min(...cast.map((figure) => figure.x - HALF_WIDTH * (figure.front ? 1 : BACK_SCALE))) - PLATE_PAD;
  const right = Math.max(...cast.map((figure) => figure.x + HALF_WIDTH * (figure.front ? 1 : BACK_SCALE))) + PLATE_PAD;
  const height = BASELINE - TOP;

  return (
    <svg
      aria-hidden={true}
      focusable={false}
      viewBox={`${left} ${TOP} ${right - left} ${height}`}
      className={twMerge("overflow-visible", CLAY, className)}
    >
      <defs>
        <linearGradient id={ids.head} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0" style={{ stopColor: "var(--clay-hi)" }} />
          <stop offset="1" style={{ stopColor: "var(--clay-mid)" }} />
        </linearGradient>
        <linearGradient id={ids.shirt} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0" style={{ stopColor: "var(--clay-hi)" }} />
          <stop offset="1" style={{ stopColor: "var(--clay-mid)" }} />
        </linearGradient>
        <linearGradient id={ids.jacket} x1="0.1" y1="0" x2="0.7" y2="1">
          <stop offset="0" style={{ stopColor: "var(--jacket-hi)" }} />
          <stop offset="1" style={{ stopColor: "var(--jacket-low)" }} />
        </linearGradient>
        <linearGradient id={ids.backJacket} x1="0.1" y1="0" x2="0.7" y2="1">
          <stop offset="0" style={{ stopColor: "var(--back-hi)" }} />
          <stop offset="1" style={{ stopColor: "var(--back-low)" }} />
        </linearGradient>
        <linearGradient id={ids.ink} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: "var(--ink-hi)" }} />
          <stop offset="1" style={{ stopColor: "var(--ink)" }} />
        </linearGradient>
        <clipPath id={ids.plate}>
          <rect x={left - 10} y={0} width={right - left + 20} height={PLATE_TOP} />
          <rect x={left} y={PLATE_TOP} width={right - left} height={BASELINE - PLATE_TOP} rx={PLATE_RADIUS} />
        </clipPath>
        <mask
          id={ids.gap}
          maskUnits="userSpaceOnUse"
          x={left - 10}
          y={0}
          width={right - left + 20}
          height={BASELINE + 10}
        >
          <rect x={left - 10} y={0} width={right - left + 20} height={BASELINE + 10} fill="white" />
          {front.map((figure) => (
            <g key={figure.kind} transform={placement(figure)}>
              <CaptainSilhouette />
            </g>
          ))}
        </mask>
      </defs>
      <rect
        x={left}
        y={PLATE_TOP}
        width={right - left}
        height={BASELINE - PLATE_TOP}
        rx={PLATE_RADIUS}
        fill="var(--plate)"
      />
      <g clipPath={`url(#${ids.plate})`}>
        <g mask={`url(#${ids.gap})`}>
          {back.map((figure) => (
            <g key={figure.kind} transform={placement(figure)}>
              <Bust kind={figure.kind} paint={paintFor(ids, false)} />
            </g>
          ))}
        </g>
        {front.map((figure) => (
          <g key={figure.kind} transform={placement(figure)}>
            <Bust kind={figure.kind} paint={paintFor(ids, true)} />
          </g>
        ))}
      </g>
    </svg>
  );
}
