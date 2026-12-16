import { Button } from "flowbite-react";
import React, { type RefObject, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LuX } from "react-icons/lu";
import { Confetti } from "~/features/postcard/components/Ceremony/Confetti";
import { EnvelopeChoreography, type EnvelopeParts } from "~/features/postcard/components/Ceremony/EnvelopeChoreography";
import { SealPlane } from "~/features/postcard/components/Ceremony/SealPlane";
import { collectionNumber } from "~/features/postcard/model/calculation/collection.calculation";
import { postcardArtUrl } from "~/features/postcard/model/mapper/artUrl.mapper";
import { postmarkDay, postmarkYear } from "~/features/postcard/model/mapper/postmark.mapper";
import type { CollectedPostcard } from "~/features/postcard/model/postcard.model";
import { modifierKey, ShortcutKeys } from "~/shared/ui/Modal/ShortcutKeys";

type Props = {
  postcards: CollectedPostcard[];
  collection: CollectedPostcard[];
  total: number;
  origin?: RefObject<HTMLElement | null>;
  landing?: RefObject<HTMLElement | null>;
  close: () => void;
  onPresented: (id: string) => void;
};

const STAGE_WIDTH = 444;
const STAGE_MARGIN = 32;
function stageScale(): number {
  return Math.min(1, (window.innerWidth - STAGE_MARGIN) / STAGE_WIDTH);
}

type PostmarkProps = {
  city: string;
  awardedAt: string;
};

function Postmark({ city, awardedAt }: PostmarkProps) {
  const arc = useId();

  return (
    <>
      <g fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <circle cx={70} cy={42} r={33} />
        <circle cx={70} cy={42} r={24} strokeWidth={1.2} />
        <path d="M10 30c6-5 12 5 18 0s12-5 18 0" />
        <path d="M10 42c6-5 12 5 18 0s12-5 18 0" />
        <path d="M10 54c6-5 12 5 18 0s12-5 18 0" />
      </g>
      <defs>
        <path id={arc} d="M43 42a27 27 0 0 1 54 0" />
      </defs>
      <text fontFamily="Roboto Mono, monospace" fontSize={8.5} fontWeight={700} fill="currentColor" letterSpacing={1.2}>
        <textPath href={`#${arc}`} startOffset="50%" textAnchor="middle">
          {city.toUpperCase()}
        </textPath>
      </text>
      <text
        x={70}
        y={46}
        fontFamily="Roboto Mono, monospace"
        fontSize={9}
        fontWeight={700}
        fill="currentColor"
        textAnchor="middle"
      >
        {postmarkDay(awardedAt)}
      </text>
      <text x={70} y={57} fontFamily="Roboto Mono, monospace" fontSize={7.5} fill="currentColor" textAnchor="middle">
        {postmarkYear(awardedAt)}
      </text>
    </>
  );
}

export function EnvelopeCeremony({ postcards, collection, total, origin, landing, close, onPresented }: Props) {
  const [queue] = useState(() => postcards);
  const [shown, setShown] = useState(0);
  const [burst, setBurst] = useState(0);
  const [busy, setBusy] = useState(true);
  const [scale, setScale] = useState(stageScale);
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLDivElement>(null);
  const frontRef = useRef<HTMLDivElement>(null);
  const flapRef = useRef<HTMLDivElement>(null);
  const sealRef = useRef<HTMLSpanElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const postmarkRef = useRef<SVGSVGElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const addRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const choreography = useRef<EnvelopeChoreography | null>(null);
  const [returnFocus] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null));

  const postcard = queue[shown];
  const isLast = shown === queue.length - 1;

  const parts = useCallback((): EnvelopeParts | null => {
    const backdrop = backdropRef.current;
    const stage = stageRef.current;
    const back = backRef.current;
    const front = frontRef.current;
    const flap = flapRef.current;
    const seal = sealRef.current;
    const card = cardRef.current;
    const postmark = postmarkRef.current;
    const caption = captionRef.current;

    if (!backdrop || !stage || !back || !front || !flap || !seal || !card || !postmark || !caption) {
      return null;
    }

    return { backdrop, stage, back, front, flap, seal, card, postmark, caption };
  }, []);

  const finish = useCallback(() => {
    choreography.current?.stop();
    close();
    window.requestAnimationFrame(() => {
      if (returnFocus?.isConnected) {
        returnFocus.focus({ preventScroll: true });
      }
    });
  }, [close, returnFocus]);

  useEffect(() => {
    const resize = () => setScale(stageScale());
    window.addEventListener("resize", resize);

    return () => window.removeEventListener("resize", resize);
  }, []);

  useEffect(() => {
    if (postcard !== undefined) {
      onPresented(postcard.id);
    }
  }, [postcard, onPresented]);

  useLayoutEffect(() => {
    const stageParts = parts();
    if (stageParts === null || postcard === undefined) {
      return;
    }

    const run = new EnvelopeChoreography(stageParts, () => scaleRef.current);
    choreography.current = run;
    setBusy(true);
    run
      .reveal(shown === 0, origin?.current ?? null, () => setBurst((count) => count + 1))
      .then((revealed) => {
        if (revealed) {
          setBusy(false);
        }
      });

    return () => run.stop();
  }, [shown, postcard, origin, parts]);

  useEffect(() => {
    if (!busy) {
      addRef.current?.focus({ preventScroll: true });
    }
  }, [busy]);

  const collect = () => {
    const run = choreography.current;
    if (busy || run === null) {
      return;
    }

    dialogRef.current?.focus({ preventScroll: true });
    setBusy(true);
    run.collect(isLast, landing?.current ?? null).then((collected) => {
      if (!collected) {
        return;
      }
      if (isLast) {
        finish();
      } else {
        setShown((current) => current + 1);
      }
    });
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      finish();
      return;
    }

    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      collect();
      return;
    }

    if (event.key !== "Tab") return;

    const focusable = [closeRef.current, busy ? null : addRef.current].filter(
      (element): element is HTMLButtonElement => element !== null,
    );
    const at = focusable.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.shiftKey ? at - 1 : at + 1;
    event.preventDefault();
    focusable[(next + focusable.length) % focusable.length]?.focus();
  };

  useEffect(() => {
    dialogRef.current?.focus({ preventScroll: true });
  }, []);

  if (postcard === undefined) {
    return null;
  }

  const number = collectionNumber(collection, postcard.id);
  const art = postcardArtUrl(postcard.imageUrl);

  return createPortal(
    <div className="fixed inset-0 z-60 font-sans">
      <div ref={backdropRef} className="postcard-ceremony__backdrop" />
      {burst > 0 && <Confetti key={burst} />}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal={true}
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="absolute inset-0 outline-none"
      >
        <p role="status" aria-live="polite" className="sr-only">
          New postcard from {postcard.city.name}, {postcard.country.name}
          {queue.length > 1 && `, ${shown + 1} of ${queue.length}`}
        </p>
        <button
          ref={closeRef}
          type="button"
          onClick={finish}
          aria-label="Close"
          className="absolute right-4 top-4 z-10 inline-flex size-10 items-center justify-center rounded-lg text-gray-300 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-indigo-400"
        >
          <LuX className="size-5" aria-hidden={true} />
        </button>
        <div className="absolute inset-0" style={{ transform: scale < 1 ? `scale(${scale})` : undefined }}>
          <div ref={stageRef} className="postcard-ceremony__stage">
            <div ref={backRef} className="postcard-ceremony__back" />
            <div ref={cardRef} className="postcard-ceremony__card">
              <div className="postcard-ceremony__face flex flex-col px-5 pb-4 pt-5 text-[#3b3226]">
                <div className="flex justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-0.5 pt-1 [overflow-wrap:anywhere]">
                    <span className="text-[11px] font-bold uppercase leading-[14px] tracking-[0.12em] text-[#7a6a4f]">
                      Greetings from
                    </span>
                    <span className="text-[26px] font-bold leading-8 text-gray-800">{postcard.city.name}</span>
                    <span className="text-[13px] leading-[18px] text-[#6b5d45]">{postcard.country.name}</span>
                  </div>
                  <div className="postcard-ceremony__stamp">
                    <img src={art} alt="" />
                  </div>
                </div>
                <svg
                  ref={postmarkRef}
                  className="postcard-ceremony__postmark"
                  width={112}
                  height={84}
                  viewBox="0 0 112 84"
                  aria-hidden={true}
                >
                  <Postmark city={postcard.city.name} awardedAt={postcard.awardedAt} />
                </svg>
                <p className="mt-[22px] max-w-[160px] text-[13px] leading-[19px]">
                  Your first visit to {postcard.city.name}. A new city for your collection.
                </p>
                <div className="mt-auto flex flex-col gap-4 border-t border-[#5a4a30]/25 pt-3">
                  <div className="mt-[18px] h-px bg-[#5a4a30]/20" />
                  <div className="h-px bg-[#5a4a30]/20" />
                  <div className="h-px bg-[#5a4a30]/20" />
                  <span className="font-mono text-[11px] leading-[14px] text-[#7a6a4f]">
                    MyPreflight · Postcard {number} of {total}
                  </span>
                </div>
              </div>
              <div className="postcard-ceremony__face postcard-ceremony__face--art">
                <img src={art} alt={`Postcard art for ${postcard.city.name}`} />
              </div>
            </div>
            <div ref={frontRef} className="postcard-ceremony__front">
              <div className="postcard-stripes" />
              <div className="postcard-envelope__paper" />
              <svg
                viewBox="0 0 444 296"
                preserveAspectRatio="none"
                className="absolute inset-0 size-full"
                aria-hidden={true}
              >
                <path d="M8 288 L222 196 L436 288" fill="none" stroke="rgb(110 90 60 / 0.3)" strokeWidth={1.2} />
              </svg>
            </div>
            <div ref={flapRef} className="postcard-ceremony__flap">
              <div className="postcard-ceremony__flap-out postcard-stripes" />
              <div className="postcard-ceremony__flap-in" />
            </div>
            <span ref={sealRef} className="postcard-seal pointer-events-none z-[5] size-[52px] border-[3px]">
              <SealPlane size={22} />
            </span>
            <div ref={captionRef} className="postcard-ceremony__caption">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-300">
                {queue.length > 1 ? `New postcard · ${shown + 1} of ${queue.length}` : "New postcard"}
              </span>
              <h2 id={titleId} className="text-3xl font-bold text-white">
                {postcard.city.name}
              </h2>
              <span className="text-sm text-slate-300">
                {postcard.country.name} · <span className="font-mono font-bold tabular-nums">{number}</span> of{" "}
                <span className="font-mono font-bold tabular-nums">{total}</span> cities
              </span>
              <Button
                ref={addRef}
                color="indigo"
                className="mt-4"
                disabled={busy}
                onClick={collect}
                aria-keyshortcuts="Meta+Enter Control+Enter"
              >
                {isLast ? "Add to collection" : "Add and open the next"}
                <ShortcutKeys keys={[modifierKey(), "↵"]} onFill={true} />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
