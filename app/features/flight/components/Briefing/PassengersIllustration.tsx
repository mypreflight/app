import React, { useId } from "react";
import { twMerge } from "tailwind-merge";
import { CabinClass } from "~/features/cabin-layout/model/cabinLayout.model";

const CLAY = [
  "[--clay-hi:var(--color-gray-100)] [--clay-mid:var(--color-gray-200)] [--clay-low:var(--color-gray-300)]",
  "[--seat-hi:var(--color-gray-500)] [--seat-low:var(--color-gray-600)] [--cover:var(--color-gray-100)]",
  "[--top-hi:var(--color-gray-400)] [--top-low:var(--color-gray-500)]",
  "[--back-hi:var(--color-gray-300)] [--back-low:var(--color-gray-400)]",
  "[--shell-hi:var(--color-gray-200)] [--shell-low:var(--color-gray-300)]",
  "[--ink:var(--color-gray-700)] [--ink-hi:var(--color-gray-600)]",
  "dark:[--clay-hi:var(--color-gray-500)] dark:[--clay-mid:var(--color-gray-600)] dark:[--clay-low:var(--color-gray-700)]",
  "dark:[--seat-hi:var(--color-gray-600)] dark:[--seat-low:var(--color-gray-700)] dark:[--cover:var(--color-gray-400)]",
  "dark:[--top-hi:var(--color-gray-800)] dark:[--top-low:var(--color-gray-900)]",
  "dark:[--back-hi:var(--color-gray-700)] dark:[--back-low:var(--color-gray-800)]",
  "dark:[--shell-hi:var(--color-gray-700)] dark:[--shell-low:var(--color-gray-800)]",
  "dark:[--ink:var(--color-gray-950)] dark:[--ink-hi:var(--color-gray-900)]",
  "[--plate:color-mix(in_oklab,var(--color-indigo-100)_80%,transparent)]",
  "dark:[--plate:color-mix(in_oklab,var(--color-indigo-900)_45%,transparent)]",
].join(" ");

const BASELINE = 140;
const TOP = 46;
const SPREAD = 40;
const PAIR_SPREAD = 22;
const BACK_SCALE = 0.84;
const HALF_WIDTH = 46;
const PLATE_TOP = 94;
const PLATE_RADIUS = 18;
const PLATE_PAD = 10;
const MOST = 3;

type Look = "short" | "long" | "headphones";

type Figure = {
  look: Look;
  x: number;
  front: boolean;
};

type Ids = Record<"head" | "seat" | "top" | "back", string>;

const SEAT = "M-30 4V-77C-30-86-23-92-14-92H14C23-92 30-86 30-77V4Z";
const COVER = "M-20-89.5C-12-91-1-91.4 0-91.4S12-91 20-89.5V-74C20-72.5 19-72 17.5-72H-17.5C-19-72-20-72.5-20-74Z";
const JACKET = "M-46 4C-46-20-40-33-22-37C-14-39-8-40 0-40C8-40 14-39 22-37C40-33 46-20 46 4Z";
const NECKLINE = "M-10.5-40.2C-6.5-34.6 6.5-34.6 10.5-40.2";
const NECK = "M-7-50V-39C-4-36.5 4-36.5 7-39V-50Z";
const SHORT =
  "M-17-60C-18.5-77-10-84 0-84C10-84 18.5-77 17-60C15.5-67 12-71 6-72.5C2-73.5-6-73-10-71C-13.5-69-16-65-17-60Z";
const LONG_BACK =
  "M-19.5-60C-21.5-78-10.5-84.5 0-84.5C10.5-84.5 21.5-78 19.5-60V-43C19.5-41 18-40 16-40H-16C-18-40-19.5-41-19.5-43Z";
const FRINGE =
  "M-16.6-61C-18.2-77-7-82 1-81.5C11-81 18-74 16.8-62C14.5-69.5 8-72.5 0.5-72C-6.5-71.5-12.5-67.5-16.6-61Z";
const HEADBAND = "M-17.5-60C-19-83 19-83 17.5-60";

function figures(travellers: number): Figure[] {
  if (travellers >= MOST) {
    return [
      { look: "long", x: -SPREAD, front: false },
      { look: "headphones", x: SPREAD, front: false },
      { look: "short", x: 0, front: true },
    ];
  }

  if (travellers === 2) {
    return [
      { look: "long", x: PAIR_SPREAD, front: false },
      { look: "short", x: -PAIR_SPREAD, front: true },
    ];
  }

  return [{ look: "short", x: 0, front: true }];
}

function placement(figure: Figure): string {
  return `translate(${figure.x} ${BASELINE}) scale(${figure.front ? 1 : BACK_SCALE})`;
}

type TravellerProps = {
  look: Look;
  front: boolean;
  ids: Ids;
};

function Traveller({ look, front, ids }: TravellerProps) {
  const head = `url(#${ids.head})`;

  return (
    <>
      <path d={SEAT} fill={`url(#${ids.seat})`} />
      <path d={COVER} fill="var(--cover)" />
      <path d={JACKET} fill={`url(#${front ? ids.top : ids.back})`} />
      <path d={NECKLINE} fill="none" stroke={front ? "var(--top-low)" : "var(--back-low)"} strokeWidth={2.4} />
      {look === "long" && <path d={LONG_BACK} fill="var(--ink)" />}
      <path d={NECK} fill="var(--clay-low)" />
      {look === "short" && (
        <>
          <ellipse cx={-16.2} cy={-60} rx={3.2} ry={4.6} fill={head} />
          <ellipse cx={16.2} cy={-60} rx={3.2} ry={4.6} fill={head} />
        </>
      )}
      <ellipse cx={0} cy={-62} rx={16} ry={17.5} fill={head} />
      {look === "short" && <path d={SHORT} fill="var(--ink)" />}
      {look === "long" && <path d={FRINGE} fill="var(--ink)" />}
      {look === "headphones" && (
        <>
          <path d={SHORT} fill="var(--ink-hi)" />
          <path d={HEADBAND} fill="none" stroke="var(--ink)" strokeWidth={3.2} strokeLinecap="round" />
          <rect x={-22} y={-68} width={8} height={15} rx={3.5} fill="var(--ink)" />
          <rect x={14} y={-68} width={8} height={15} rx={3.5} fill="var(--ink)" />
        </>
      )}
    </>
  );
}

type GradientProps = {
  id: string;
  from: string;
  to: string;
};

function Gradient({ id, from, to }: GradientProps) {
  return (
    <linearGradient id={id} x1="0.1" y1="0" x2="0.7" y2="1">
      <stop offset="0" style={{ stopColor: `var(${from})` }} />
      <stop offset="1" style={{ stopColor: `var(${to})` }} />
    </linearGradient>
  );
}

type Props = {
  travellers: number;
  className?: string;
};

export function PassengersIllustration({ travellers, className }: Props) {
  const base = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ids: Ids = { head: `${base}-head`, seat: `${base}-seat`, top: `${base}-top`, back: `${base}-back` };
  const plate = `${base}-plate`;
  const gap = `${base}-gap`;

  const cast = figures(travellers);
  const front = cast.filter((figure) => figure.front);
  const back = cast.filter((figure) => !figure.front);
  const left = Math.min(...cast.map((figure) => figure.x - HALF_WIDTH * (figure.front ? 1 : BACK_SCALE))) - PLATE_PAD;
  const right = Math.max(...cast.map((figure) => figure.x + HALF_WIDTH * (figure.front ? 1 : BACK_SCALE))) + PLATE_PAD;

  return (
    <svg
      aria-hidden={true}
      focusable={false}
      viewBox={`${left} ${TOP} ${right - left} ${BASELINE - TOP}`}
      className={twMerge("overflow-visible", CLAY, className)}
    >
      <defs>
        <Gradient id={ids.head} from="--clay-hi" to="--clay-mid" />
        <Gradient id={ids.seat} from="--seat-hi" to="--seat-low" />
        <Gradient id={ids.top} from="--top-hi" to="--top-low" />
        <Gradient id={ids.back} from="--back-hi" to="--back-low" />
        <clipPath id={plate}>
          <rect x={left - 10} y={0} width={right - left + 20} height={PLATE_TOP} />
          <rect x={left} y={PLATE_TOP} width={right - left} height={BASELINE - PLATE_TOP} rx={PLATE_RADIUS} />
        </clipPath>
        <mask id={gap} maskUnits="userSpaceOnUse" x={left - 10} y={0} width={right - left + 20} height={BASELINE + 10}>
          <rect x={left - 10} y={0} width={right - left + 20} height={BASELINE + 10} fill="white" />
          {front.map((figure) => (
            <g
              key={figure.look}
              transform={placement(figure)}
              fill="black"
              stroke="black"
              strokeWidth={3.5}
              strokeLinejoin="round"
            >
              <path d={SEAT} />
              <path d={JACKET} />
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
      <g clipPath={`url(#${plate})`}>
        <g mask={`url(#${gap})`}>
          {back.map((figure) => (
            <g key={figure.look} transform={placement(figure)}>
              <Traveller look={figure.look} front={false} ids={ids} />
            </g>
          ))}
        </g>
        {front.map((figure) => (
          <g key={figure.look} transform={placement(figure)}>
            <Traveller look={figure.look} front={true} ids={ids} />
          </g>
        ))}
      </g>
    </svg>
  );
}

const SEAT_HEIGHT = 48;
const SEAT_PLATE_TOP = 36;
const SEAT_PLATE_RADIUS = 6;

const SEAT_WIDTHS: Record<CabinClass, number> = {
  [CabinClass.First]: 58,
  [CabinClass.Business]: 50,
  [CabinClass.PremiumEconomy]: 36,
  [CabinClass.Economy]: 32,
};

type SeatPaint = { seat: string; shell: string };

type SeatFrameProps = {
  front: number;
  rear: number;
  from: number;
  to: number;
};

function SeatFrame({ front, rear, from, to }: SeatFrameProps) {
  return (
    <>
      <rect x={front} y={29} width={2.8} height={12} fill="var(--seat-low)" />
      <rect x={rear} y={29} width={2.8} height={12} fill="var(--seat-low)" />
      <rect x={from} y={39.6} width={to - from} height={2.8} rx={1.4} fill="var(--seat-low)" />
    </>
  );
}

type EconomySeatProps = {
  paint: SeatPaint;
};

function EconomySeat({ paint }: EconomySeatProps) {
  return (
    <>
      <SeatFrame front={9} rear={19} from={6} to={25} />
      <path d="M17.6 31L21.2 5.8C21.5 3.7 23.3 2.4 25.4 2.7C27.5 3 28.9 4.9 28.6 7L25 31Z" fill={paint.seat} />
      <path d="M21 9.6L21.6 5.4C21.8 4.2 22.8 3.4 24 3.5L26.4 3.8L25.6 10.2Z" fill="var(--cover)" />
      <rect x={4} y={25.4} width={21} height={5.8} rx={2.9} fill={paint.seat} />
    </>
  );
}

type PremiumEconomySeatProps = {
  paint: SeatPaint;
};

function PremiumEconomySeat({ paint }: PremiumEconomySeatProps) {
  return (
    <>
      <SeatFrame front={12} rear={22} from={9} to={28} />
      <path d="M21.4 31L27.4 6.2C28 3.9 30.3 2.5 32.6 3.1C34.9 3.7 36.3 6 35.7 8.3L29.6 31Z" fill={paint.seat} />
      <path d="M26.9 10.6L28.2 5.3C28.5 4.1 29.7 3.4 30.9 3.6L33.9 4.4L32.3 11.4Z" fill="var(--cover)" />
      <path d="M9.4 26.4L2.6 33.8C1.9 34.6 2.4 35.8 3.5 35.8H6.3L13.4 28.3Z" fill={paint.seat} />
      <rect x={6.5} y={24.6} width={25} height={6.6} rx={3.3} fill={paint.seat} />
    </>
  );
}

type BusinessSeatProps = {
  paint: SeatPaint;
};

function BusinessSeat({ paint }: BusinessSeatProps) {
  return (
    <>
      <path
        d="M6 38V28C6 26.3 7.3 25 9 25H29.5C31.4 25 32.9 23.9 33.5 22.1L36.4 13.6C37 11.8 38.7 10.6 40.6 10.6H45C46.7 10.6 48 11.9 48 13.6V38Z"
        fill={paint.shell}
      />
      <rect x={17} y={28} width={22} height={10} rx={1.5} fill="var(--seat-low)" />
      <path d="M31.4 29L40.6 7.6C41.5 5.6 43.8 4.6 45.8 5.5C47.8 6.4 48.8 8.7 47.9 10.7L39.4 29Z" fill={paint.seat} />
      <path d="M40.4 12.2L42.8 6.9C43.3 5.8 44.6 5.3 45.7 5.8L47.6 6.6L45 12.9Z" fill="var(--cover)" />
      <rect x={2} y={23.4} width={18} height={5.8} rx={2.9} fill={paint.seat} />
      <rect x={15} y={23.4} width={25} height={6.4} rx={3.2} fill={paint.seat} />
    </>
  );
}

type FirstSuiteProps = {
  paint: SeatPaint;
};

function FirstSuite({ paint }: FirstSuiteProps) {
  return (
    <>
      <path
        d="M2 38V17C2 15.3 3.3 14 5 14H39.6C41.5 14 43 12.7 43.4 10.9L44 8C44.4 6.2 46 5 47.8 5H53C54.7 5 56 6.3 56 8V38Z"
        fill={paint.shell}
      />
      <rect x={6} y={17} width={10} height={6} rx={1.2} fill="var(--ink)" />
      <rect x={6} y={26} width={46} height={12} rx={1.5} fill="var(--seat-low)" />
      <rect x={6} y={21.4} width={46} height={6.2} rx={3.1} fill={paint.seat} />
      <rect x={39.5} y={15.6} width={11.5} height={6.4} rx={3.2} fill="var(--cover)" />
    </>
  );
}

const SEATS: Record<CabinClass, (props: { paint: SeatPaint }) => React.JSX.Element> = {
  [CabinClass.First]: FirstSuite,
  [CabinClass.Business]: BusinessSeat,
  [CabinClass.PremiumEconomy]: PremiumEconomySeat,
  [CabinClass.Economy]: EconomySeat,
};

type SeatProps = {
  cabin: CabinClass;
  className?: string;
};

export function CabinSeatIllustration({ cabin, className }: SeatProps) {
  const base = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ids = { seat: `${base}-seat`, shell: `${base}-shell` };
  const width = SEAT_WIDTHS[cabin];
  const Seat = SEATS[cabin];

  return (
    <svg
      aria-hidden={true}
      focusable={false}
      viewBox={`0 0 ${width} ${SEAT_HEIGHT}`}
      className={twMerge("overflow-visible", CLAY, className)}
    >
      <defs>
        <Gradient id={ids.seat} from="--seat-hi" to="--seat-low" />
        <Gradient id={ids.shell} from="--shell-hi" to="--shell-low" />
      </defs>
      <rect
        x={0}
        y={SEAT_PLATE_TOP}
        width={width}
        height={SEAT_HEIGHT - SEAT_PLATE_TOP}
        rx={SEAT_PLATE_RADIUS}
        fill="var(--plate)"
      />
      <Seat paint={{ seat: `url(#${ids.seat})`, shell: `url(#${ids.shell})` }} />
    </svg>
  );
}

const TECHNICAL_SEAT_WIDTH = 30;
const TECHNICAL_SEAT_STEP = 33;
const MOST_TECHNICAL_SEATS = 3;

type TechnicalSeatProps = {
  x: number;
  seat: string;
  wall: string;
};

function TechnicalSeat({ x, seat, wall }: TechnicalSeatProps) {
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x={22.5} y={1} width={6} height={39} rx={1.8} fill={wall} />
      <rect x={17.2} y={3.4} width={5.8} height={7.6} rx={2.4} fill="var(--cover)" />
      <rect x={17.2} y={10.2} width={5.8} height={18} rx={2.4} fill={seat} />
      <rect x={3.5} y={25.8} width={20} height={5} rx={2.5} fill={seat} />
      <path
        d="M18.2 12.2C13.4 14.6 10.4 19.4 9.6 25.8"
        fill="none"
        stroke="var(--ink)"
        strokeWidth={1.7}
        strokeLinecap="round"
      />
      <rect x={7.4} y={21.8} width={4.4} height={3.6} rx={0.9} fill="var(--ink)" />
      <circle cx={22} cy={28.3} r={1.7} fill="var(--ink)" />
    </g>
  );
}

type TechnicalSeatsProps = {
  seats: number;
  className?: string;
};

export function TechnicalSeatsIllustration({ seats, className }: TechnicalSeatsProps) {
  const base = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ids = { seat: `${base}-seat`, wall: `${base}-wall` };
  const shown = Math.min(Math.max(seats, 1), MOST_TECHNICAL_SEATS);
  const offsets = Array.from({ length: shown }, (_, index) => index * TECHNICAL_SEAT_STEP);
  const width = offsets[offsets.length - 1] + TECHNICAL_SEAT_WIDTH;

  return (
    <svg
      aria-hidden={true}
      focusable={false}
      viewBox={`0 0 ${width} ${SEAT_HEIGHT}`}
      className={twMerge("overflow-visible", CLAY, className)}
    >
      <defs>
        <Gradient id={ids.seat} from="--seat-hi" to="--seat-low" />
        <Gradient id={ids.wall} from="--back-hi" to="--back-low" />
      </defs>
      <rect
        x={0}
        y={SEAT_PLATE_TOP}
        width={width}
        height={SEAT_HEIGHT - SEAT_PLATE_TOP}
        rx={SEAT_PLATE_RADIUS}
        fill="var(--plate)"
      />
      {offsets.map((x) => (
        <TechnicalSeat key={x} x={x} seat={`url(#${ids.seat})`} wall={`url(#${ids.wall})`} />
      ))}
    </svg>
  );
}
