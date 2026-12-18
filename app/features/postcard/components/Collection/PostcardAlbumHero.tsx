import React, { type Ref, useId } from "react";
import { twMerge } from "tailwind-merge";
import { PrintSource } from "~/features/postcard/model/album.model";
import { citiesToGo } from "~/features/postcard/model/calculation/album.calculation";
import { postcardArtUrl } from "~/features/postcard/model/mapper/artUrl.mapper";
import type { CollectedPostcard } from "~/features/postcard/model/postcard.model";
import { useElementSize } from "~/shared/hooks/useElementSize";
import { skyPhaseAt } from "~/shared/lib/skyPhase";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { CountryFlag } from "~/shared/ui/Display/CountryFlag";
import { HERO_FIGURE, ON_SKY_MUTED } from "~/shared/ui/Layout/skyBandLayout";

const TICK_PITCH = 3;
const TICK_WIDTH = 2;
const SHARPEST_TICK_DEVICE_PX = 2.5;

type RulerProps = {
  count: number;
  total: number;
};

function CollectionRuler({ count, total }: RulerProps) {
  const { ref, width } = useElementSize<HTMLDivElement>();
  const collectedPattern = useId();
  const toGoPattern = useId();
  const collected = Math.min(count, total);
  const pitch = total === 0 ? 0 : width / total;
  const ticked = pitch * (window.devicePixelRatio || 1) >= SHARPEST_TICK_DEVICE_PX;
  const span = Math.max(total, 1) * TICK_PITCH;

  return (
    <div
      ref={ref}
      role="img"
      aria-label={`${count.toLocaleString("en-US")} of ${total.toLocaleString("en-US")} cities collected`}
      className="relative h-[22px]"
    >
      <svg
        viewBox={`0 0 ${span} 14`}
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-1 h-3.5 w-full"
        aria-hidden={true}
      >
        <defs>
          <pattern id={collectedPattern} width={TICK_PITCH} height={14} patternUnits="userSpaceOnUse">
            <rect width={TICK_WIDTH} height={14} className="fill-indigo-600 dark:fill-indigo-300" />
          </pattern>
          <pattern id={toGoPattern} width={TICK_PITCH} height={14} patternUnits="userSpaceOnUse">
            <rect width={TICK_WIDTH} height={14} className="fill-indigo-950/20 dark:fill-indigo-100/20" />
          </pattern>
        </defs>
        <rect
          width={collected * TICK_PITCH}
          height={14}
          fill={ticked ? `url(#${collectedPattern})` : undefined}
          className={ticked ? undefined : "fill-indigo-600/70 dark:fill-indigo-300/70"}
        />
        <rect
          x={collected * TICK_PITCH}
          width={(total - collected) * TICK_PITCH}
          height={14}
          fill={ticked ? `url(#${toGoPattern})` : undefined}
          className={ticked ? undefined : "fill-indigo-950/15 dark:fill-indigo-100/15"}
        />
      </svg>
      {collected > 0 && (
        <span
          className="absolute top-0 h-[22px] w-0.5 rounded-full bg-gray-900 dark:bg-white"
          style={{ left: `${((collected - 1) / Math.max(total, 1)) * 100}%` }}
        />
      )}
    </div>
  );
}

type FrontProps = {
  latest: CollectedPostcard | null;
  lifted: boolean;
  onOpen: (postcard: CollectedPostcard, print: HTMLElement) => void;
};

function Front({ latest, lifted, onOpen }: FrontProps) {
  if (latest === null) {
    return <div className="postcard-paper postcard-paper--back postcard-fan--front inset-0" />;
  }

  return (
    <button
      type="button"
      data-print={latest.id}
      data-source={PrintSource.Hero}
      data-lifted={lifted}
      onClick={(event) => onOpen(latest, event.currentTarget)}
      aria-label={`See the postcard from ${latest.city.name} larger`}
      className="postcard-paper postcard-paper--art postcard-fan--front inset-0 cursor-zoom-in focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-indigo-500 dark:focus-visible:outline-indigo-400"
    >
      <img src={postcardArtUrl(latest.imageUrl)} alt="" decoding="async" />
    </button>
  );
}

type StackProps = FrontProps & {
  previous: CollectedPostcard | null;
  slotRef?: Ref<HTMLDivElement>;
};

function Stack({ latest, previous, lifted, onOpen, slotRef }: StackProps) {
  return (
    <div className="postcard-album-stack absolute z-[3] bottom-[30px] right-12 h-[470px] w-[340px] @max-[760px]:relative @max-[760px]:bottom-auto @max-[760px]:right-auto @max-[760px]:order-first @max-[760px]:-mb-3.5 @max-[760px]:-mt-[175px] @max-[760px]:h-[420px] @max-[760px]:w-[300px] @max-[760px]:scale-[0.8] @max-[760px]:self-center">
      <div className="postcard-paper postcard-paper--back postcard-fan--back left-1.5 top-28 -rotate-[11deg]" />
      {previous === null ? (
        <div className="postcard-paper postcard-paper--back postcard-fan--middle left-6 top-[90px] -rotate-5" />
      ) : (
        <div className="postcard-paper postcard-paper--art postcard-fan--middle left-6 top-[90px] -rotate-5">
          <img src={postcardArtUrl(previous.imageUrl)} alt="" loading="lazy" decoding="async" />
        </div>
      )}
      <div ref={slotRef} className="absolute left-[84px] top-16 h-80 w-60 rotate-4">
        <Front latest={latest} lifted={lifted} onOpen={onOpen} />
      </div>
    </div>
  );
}

type Props = {
  latest: CollectedPostcard | null;
  previous: CollectedPostcard | null;
  count: number;
  total: number;
  lifted: boolean;
  slotRef?: Ref<HTMLDivElement>;
  onOpen: (postcard: CollectedPostcard, print: HTMLElement) => void;
};

export function PostcardAlbumHero({ latest, previous, count, total, lifted, slotRef, onOpen }: Props) {
  const titleId = useId();
  const toGo = citiesToGo(count, total);

  return (
    <section
      aria-labelledby={titleId}
      data-sky={latest?.firstLanding ? skyPhaseAt(latest.firstLanding.airport.timezone) : "day"}
      className="sky-band relative isolate mt-[76px] flex min-h-[360px] flex-col rounded-2xl border border-indigo-300/60 dark:border-indigo-300/20 @max-[760px]:mt-[96px]"
    >
      <Stack latest={latest} previous={previous} lifted={lifted} onOpen={onOpen} slotRef={slotRef} />

      <div className="relative z-[2] flex min-w-0 flex-col px-10 pt-9 pe-[420px] @max-[760px]:px-6 @max-[760px]:pt-4 @max-[760px]:text-center">
        {latest === null ? (
          <>
            <h2 id={titleId} className="text-4xl font-bold text-gray-900 text-balance dark:text-white">
              No postcards yet
            </h2>
            <p className={twMerge("mt-3 text-sm", ON_SKY_MUTED)}>The cities you reach send you a postcard.</p>
          </>
        ) : (
          <>
            <h2
              id={titleId}
              className="text-6xl font-bold tracking-tight text-gray-900 text-balance hyphens-auto [overflow-wrap:anywhere] dark:text-white @max-[960px]:text-5xl @max-[560px]:text-4xl"
            >
              {latest.city.name}
            </h2>
            <span
              className={twMerge(
                "mt-4 flex min-w-0 items-center gap-2 text-sm @max-[760px]:justify-center",
                "text-gray-900 dark:text-white",
              )}
            >
              <CountryFlag code={latest.country.code} name={latest.country.name} />
              <span className="truncate">{latest.country.name}</span>
              <span className={ON_SKY_MUTED}>·</span>
              <span className="font-mono font-semibold tabular-nums">
                <FormattedIcaoDate date={new Date(latest.awardedAt)} />
              </span>
            </span>
            <p className={twMerge("mt-2 text-sm", ON_SKY_MUTED)}>
              {count === 1 ? "Your first postcard." : `The latest of your ${count.toLocaleString("en-US")} postcards.`}
            </p>
          </>
        )}
      </div>

      <div className="relative mt-auto border-t border-indigo-900/15 px-10 pb-5 pt-4 dark:border-indigo-200/20 @max-[760px]:mt-16 @max-[760px]:px-6">
        <div aria-hidden={true} className="sky-band-clouds inset-x-0 bottom-[calc(100%+1px)]" />
        <div className="me-[380px] flex flex-col gap-2.5 @max-[760px]:me-0">
          <div className="flex items-baseline justify-between gap-4">
            <span className={twMerge("text-sm", ON_SKY_MUTED)}>
              <span className={twMerge(HERO_FIGURE, "text-3xl")}>{count.toLocaleString("en-US")}</span> of{" "}
              {total.toLocaleString("en-US")} cities
            </span>
            <span className={twMerge("text-sm", ON_SKY_MUTED)}>
              {toGo === 0 ? (
                "Every city collected"
              ) : (
                <>
                  <span className={twMerge(HERO_FIGURE, "text-sm")}>{toGo.toLocaleString("en-US")}</span> to go
                </>
              )}
            </span>
          </div>
          <CollectionRuler count={count} total={total} />
        </div>
      </div>
    </section>
  );
}
