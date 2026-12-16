import React, { useLayoutEffect, useRef } from "react";
import { twMerge } from "tailwind-merge";
import { moonTrip } from "~/features/stats/model/calculation/moonTrip.calculation";
import type { MoonTrip } from "~/features/stats/model/moonTrip.model";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import { FigureLabel } from "~/shared/ui/Display/FigureLabel";
import { TINTED_FIGURE, TINTED_MUTED, TINTED_TILE } from "~/shared/ui/Layout/tintedCardLayout";

const TRACK = "M70,64 C170,6 380,10 478,56 A22,22 0 1 1 478,96 C380,142 170,146 70,88";
const TRACK_LENGTH = 1000;
const REVEAL_MS = 2000;

function nauticalMiles(value: number): string {
  return Math.round(value).toLocaleString("en-US");
}

function aroundTheEarth(times: number): string {
  return times < 1
    ? `${Math.round(times * 100)}% of the way around the Earth`
    : `${times.toLocaleString("en-US", { maximumFractionDigits: 1 })} times around the Earth`;
}

function tripLabel(trip: MoonTrip): string {
  return trip.trips === 0 ? "To the Moon and back" : `Moon and back ${trip.trips}× · next trip`;
}

function percent(share: number): string {
  return `${Math.floor(share * 100)}%`;
}

function easeOut(fraction: number): number {
  return 1 - (1 - fraction) ** 3;
}

type Props = {
  distanceNm: number;
  reveal: boolean;
};

export function MoonTripTile({ distanceNm, reveal }: Props) {
  const trip = moonTrip(distanceNm);
  const trackRef = useRef<SVGPathElement>(null);
  const progressRef = useRef<SVGPathElement>(null);
  const dotRef = useRef<SVGCircleElement>(null);
  const distanceRef = useRef<HTMLSpanElement>(null);
  const shareRef = useRef<HTMLSpanElement>(null);
  const played = useRef(false);

  useLayoutEffect(() => {
    const track = trackRef.current;
    const progress = progressRef.current;
    const dot = dotRef.current;
    const distance = distanceRef.current;
    const share = shareRef.current;

    if (!track || !progress || !dot || !distance || !share) {
      return;
    }

    const draw = (fraction: number) => {
      const along = trip.share * fraction;
      const point = track.getPointAtLength(track.getTotalLength() * along);
      progress.style.strokeDashoffset = String(TRACK_LENGTH * (1 - along));
      progress.style.visibility = along > 0 ? "visible" : "hidden";
      dot.setAttribute("cx", point.x.toFixed(1));
      dot.setAttribute("cy", point.y.toFixed(1));
      distance.textContent = nauticalMiles(distanceNm * fraction);
      share.textContent = percent(along);
    };

    if (played.current || prefersReducedMotion()) {
      draw(1);
      return;
    }

    if (!reveal) {
      draw(0);
      return;
    }

    played.current = true;
    const started = performance.now();
    let frame = 0;
    const step = (time: number) => {
      const fraction = Math.min(1, (time - started) / REVEAL_MS);
      draw(easeOut(fraction));
      if (fraction < 1) {
        frame = requestAnimationFrame(step);
      }
    };
    frame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frame);
      draw(1);
    };
  }, [reveal, distanceNm, trip.share]);

  return (
    <div className={twMerge(TINTED_TILE, "gap-1.5 px-4 pb-3 pt-3.5")}>
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <div className="flex flex-col gap-0.5">
          <FigureLabel>Flown</FigureLabel>
          <span className={twMerge(TINTED_FIGURE, "whitespace-nowrap text-3xl")}>
            <span ref={distanceRef} aria-hidden={true} />
            <span className="sr-only">{nauticalMiles(distanceNm)}</span>
            <span className="ms-1 text-base font-normal text-gray-500 dark:text-gray-400">nm</span>
          </span>
        </div>
        <span className="text-[13px] leading-5 text-indigo-700 dark:text-indigo-300">
          {aroundTheEarth(trip.aroundEarth)}
        </span>
      </div>
      <svg
        viewBox="0 0 560 150"
        className="block h-auto w-full overflow-visible"
        role="img"
        aria-label={`Earth to the Moon and back: ${percent(trip.share)} flown, ${nauticalMiles(trip.toGo)} nm to go`}
      >
        <path
          ref={trackRef}
          d={TRACK}
          fill="none"
          strokeWidth={1.5}
          strokeDasharray="2 5"
          strokeLinecap="round"
          className="stroke-indigo-400/50 dark:stroke-indigo-200/25"
        />
        <path
          ref={progressRef}
          d={TRACK}
          pathLength={TRACK_LENGTH}
          fill="none"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeDasharray={`${TRACK_LENGTH} ${TRACK_LENGTH}`}
          strokeDashoffset={TRACK_LENGTH}
          className="stroke-indigo-500 dark:stroke-indigo-300"
        />
        <circle
          cx={46}
          cy={76}
          r={26}
          strokeWidth={1.5}
          className="fill-indigo-100 stroke-indigo-400/60 dark:fill-[#1b2250] dark:stroke-indigo-300/60"
        />
        <ellipse
          cx={46}
          cy={76}
          rx={11}
          ry={26}
          fill="none"
          strokeWidth={1}
          className="stroke-indigo-400/40 dark:stroke-indigo-300/30"
        />
        <path
          d="M20,76 H72 M24,63 H68 M24,89 H68"
          fill="none"
          strokeWidth={1}
          className="stroke-indigo-400/30 dark:stroke-indigo-300/20"
        />
        <circle
          cx={486}
          cy={76}
          r={12}
          strokeWidth={1.5}
          className="fill-gray-200 stroke-gray-400/70 dark:fill-[#353a5e] dark:stroke-indigo-200/50"
        />
        <circle cx={482} cy={72} r={2.6} className="fill-gray-400/40 dark:fill-indigo-200/20" />
        <circle cx={490} cy={80} r={1.7} className="fill-gray-400/40 dark:fill-indigo-200/20" />
        <text
          x={46}
          y={124}
          textAnchor="middle"
          className="fill-gray-500 text-[20px] @min-[560px]/activity:text-[12px] dark:fill-gray-400"
        >
          Earth
        </text>
        <text x={516} y={80} className="fill-gray-500 text-[20px] @min-[560px]/activity:text-[12px] dark:fill-gray-400">
          Moon
        </text>
        <circle
          ref={dotRef}
          cx={70}
          cy={64}
          r={5.5}
          strokeWidth={2}
          className="fill-indigo-500 stroke-white dark:fill-indigo-300"
        />
      </svg>
      <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-1">
        <span className="text-[13px] font-semibold leading-5 text-gray-900 dark:text-white">
          {tripLabel(trip)} · <span ref={shareRef} className="font-mono font-bold tabular-nums" />
        </span>
        <span className={TINTED_MUTED}>
          <span className="font-mono tabular-nums text-gray-700 dark:text-gray-300">{nauticalMiles(trip.toGo)}</span> nm
          to go
        </span>
      </div>
    </div>
  );
}
