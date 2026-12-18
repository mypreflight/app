import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LuChevronLeft, LuChevronRight, LuRefreshCw, LuX } from "react-icons/lu";
import {
  foldAway,
  growFrom,
  revealAround,
  slideIn,
} from "~/features/postcard/components/Collection/PostcardViewerMotion";
import { PostcardBack } from "~/features/postcard/components/PostcardBack";
import { PostcardImage } from "~/features/postcard/components/PostcardImage";
import type { CollectedPostcard } from "~/features/postcard/model/postcard.model";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";

const ON_SCRIM_BUTTON =
  "inline-flex cursor-pointer items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400";

const KEY =
  "inline-grid h-5 min-w-5 place-items-center rounded bg-white/10 px-[5px] font-sans text-xs/none font-semibold";

type BrowseButtonProps = {
  step: number;
  onBrowse: (step: number) => void;
  className: string;
};

function BrowseButton({ step, onBrowse, className }: BrowseButtonProps) {
  const Chevron = step < 0 ? LuChevronLeft : LuChevronRight;

  return (
    <button
      type="button"
      onClick={() => onBrowse(step)}
      aria-label={step < 0 ? "Previous postcard" : "Next postcard"}
      className={`${ON_SCRIM_BUTTON} ${className}`}
    >
      <Chevron className="size-5" aria-hidden={true} />
    </button>
  );
}

type Props = {
  postcard: CollectedPostcard;
  number: number;
  total: number;
  browsable: boolean;
  origin: HTMLElement | null;
  landing: (postcard: CollectedPostcard) => HTMLElement | null;
  onBrowse: (step: number) => void;
  close: () => void;
};

export function PostcardViewer({ postcard, number, total, browsable, origin, landing, onBrowse, close }: Props) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLDivElement>(null);
  const shownId = useRef(postcard.id);
  const lastStep = useRef(0);
  const [openedFrom] = useState(origin);
  const [returnFocus] = useState(() => (document.activeElement instanceof HTMLElement ? document.activeElement : null));
  const [turnedId, setTurnedId] = useState<string | null>(null);
  const turned = turnedId === postcard.id;

  useLayoutEffect(() => {
    const card = cardRef.current;
    const scrim = scrimRef.current;
    const caption = captionRef.current;

    dialogRef.current?.focus({ preventScroll: true });

    if (card === null || scrim === null || caption === null) {
      return;
    }

    const opening = [...revealAround(scrim, caption), growFrom(card, openedFrom)];

    return () => {
      for (const animation of opening) {
        animation.cancel();
      }
    };
  }, [openedFrom]);

  useLayoutEffect(() => {
    if (shownId.current === postcard.id) {
      return;
    }

    shownId.current = postcard.id;

    if (cardRef.current !== null) {
      slideIn(cardRef.current, lastStep.current);
    }
  }, [postcard.id]);

  const leave = () => {
    const card = cardRef.current;
    const scrim = scrimRef.current;
    const target = landing(postcard);

    if (card !== null && scrim !== null) {
      foldAway(card, scrim, target);
    }

    close();

    const focusAfter = target ?? returnFocus;
    window.requestAnimationFrame(() => {
      if (focusAfter?.isConnected) {
        focusAfter.focus({ preventScroll: true });
      }
    });
  };

  const browse = (step: number) => {
    if (!browsable) {
      return;
    }

    lastStep.current = step;
    onBrowse(step);
  };

  const turn = () => setTurnedId(turned ? null : postcard.id);

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      leave();
      return;
    }

    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      browse(event.key === "ArrowRight" ? 1 : -1);
      return;
    }

    if (event.key !== "Tab" || dialogRef.current === null) {
      return;
    }

    const focusable = Array.from(
      dialogRef.current.querySelectorAll<HTMLButtonElement>("button:not([disabled])"),
    ).filter((button) => button.checkVisibility());
    const at = focusable.indexOf(document.activeElement as HTMLButtonElement);
    const next = event.shiftKey ? at - 1 : at + 1;
    event.preventDefault();
    focusable[(next + focusable.length) % focusable.length]?.focus();
  };

  const awarded = new Date(postcard.awardedAt);

  return createPortal(
    <div className="fixed inset-0 z-60 font-sans">
      <div ref={scrimRef} className="postcard-viewer__scrim" aria-hidden={true} />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal={true}
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            leave();
          }
        }}
        className="absolute inset-0 flex items-center justify-center outline-none"
      >
        <p role="status" aria-live="polite" className="sr-only">
          Postcard {number} of {total}: {postcard.city.name}, {postcard.country.name}
        </p>
        <button
          type="button"
          onClick={leave}
          aria-label="Close"
          className={`${ON_SCRIM_BUTTON} absolute right-4 top-4 size-10 rounded-lg`}
        >
          <LuX className="size-5" aria-hidden={true} />
        </button>
        {browsable && (
          <>
            <BrowseButton
              step={-1}
              onBrowse={browse}
              className="absolute left-6 top-1/2 size-12 -translate-y-1/2 max-sm:hidden"
            />
            <BrowseButton
              step={1}
              onBrowse={browse}
              className="absolute right-6 top-1/2 size-12 -translate-y-1/2 max-sm:hidden"
            />
          </>
        )}

        <div className="flex flex-col items-center gap-6">
          <div ref={cardRef} className="postcard-viewer__card" data-turned={turned}>
            <div className="postcard-viewer__flip">
              <div className="postcard-face postcard-face--art" aria-hidden={turned}>
                <PostcardImage
                  imageUrl={postcard.imageUrl}
                  cityName={postcard.city.name}
                  width={postcard.width}
                  height={postcard.height}
                  className="h-full rounded-[4px]"
                />
              </div>
              <div className="postcard-face postcard-face--turned" aria-hidden={!turned}>
                <PostcardBack postcard={postcard} number={number} total={total} />
              </div>
            </div>
          </div>

          <div
            ref={captionRef}
            className="flex max-w-[min(560px,calc(100vw-32px))] flex-col items-center gap-1.5 text-center"
          >
            <h2 id={titleId} className="text-3xl font-bold text-white text-balance [overflow-wrap:anywhere]">
              {postcard.city.name}
            </h2>
            <span className="text-sm text-slate-300">
              {postcard.country.name} ·{" "}
              <span className="font-mono">
                <FormattedIcaoDate date={awarded} />
              </span>{" "}
              · postcard <span className="font-mono font-bold tabular-nums">{number.toLocaleString("en-US")}</span> of{" "}
              <span className="font-mono font-bold tabular-nums">{total.toLocaleString("en-US")}</span>
            </span>
            <div className="mt-3 flex items-center gap-4">
              {browsable && <BrowseButton step={-1} onBrowse={browse} className="size-11 sm:hidden" />}
              <button
                type="button"
                onClick={turn}
                className={`${ON_SCRIM_BUTTON} h-10 gap-2 rounded-lg px-4 text-sm font-semibold pointer-coarse:h-11`}
              >
                <LuRefreshCw className="size-4" aria-hidden={true} />
                {turned ? "Show the art" : "Turn over"}
              </button>
              {browsable && <BrowseButton step={1} onBrowse={browse} className="size-11 sm:hidden" />}
            </div>
            <span
              aria-hidden={true}
              className="mt-2 flex items-center gap-1 text-xs text-slate-400 pointer-coarse:hidden"
            >
              {browsable && (
                <>
                  <kbd className={KEY}>←</kbd>
                  <kbd className={KEY}>→</kbd>
                  <span className="me-2">to browse</span>
                </>
              )}
              <kbd className={KEY}>Esc</kbd>
              <span>to close</span>
            </span>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
