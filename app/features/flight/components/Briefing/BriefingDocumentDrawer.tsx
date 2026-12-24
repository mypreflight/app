import React, { type ReactNode, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { LuX } from "react-icons/lu";
import { twMerge } from "tailwind-merge";

export type DrawerWidth = "content" | "document" | "split" | "wide";

const WIDTHS: Record<DrawerWidth, string> = {
  content: "w-max min-w-[min(100%,26rem)] max-w-full",
  document: "max-w-[45rem]",
  split: "max-w-[58.5rem]",
  wide: "max-w-5xl",
};

type Props = {
  title: string;
  summary?: ReactNode;
  width?: DrawerWidth;
  returnFocusTo?: string;
  className?: string;
  onClose: () => void;
  children: ReactNode;
};

function focusTarget(opener: HTMLElement | null, fallback: string | undefined): HTMLElement | null {
  if (opener !== null && opener !== document.body && opener.isConnected) {
    return opener;
  }

  return fallback === undefined ? null : document.querySelector<HTMLElement>(fallback);
}

export function BriefingDocumentDrawer({
  title,
  summary,
  width = "document",
  returnFocusTo,
  className,
  onClose,
  children,
}: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const closing = useRef(false);
  const opener = useRef<HTMLElement | null>(null);
  const [closed, setClosed] = useState(false);

  const fallbackRef = useRef(returnFocusTo);
  fallbackRef.current = returnFocusTo;

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const close = useCallback(() => {
    if (closing.current) {
      return;
    }

    closing.current = true;
    focusTarget(opener.current, fallbackRef.current)?.focus({ preventScroll: true });
    setClosed(true);
    onCloseRef.current();
  }, []);

  useLayoutEffect(() => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.focus({ preventScroll: true });

    return () => {
      if (!closing.current) {
        focusTarget(opener.current, fallbackRef.current)?.focus({ preventScroll: true });
      }
    };
  }, []);

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && panelRef.current?.contains(document.activeElement)) {
        close();
      }
    };

    document.addEventListener("keydown", closeOnEscape);

    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [close]);

  if (closed) {
    return null;
  }

  return (
    <div className="modal-scrim fixed inset-0 z-40">
      <div aria-hidden={true} onClick={close} className="absolute inset-0" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal={true}
        aria-labelledby={titleId}
        tabIndex={-1}
        className={twMerge("drawer-panel modal-shell fixed inset-y-0 end-0 flex w-full", WIDTHS[width])}
      >
        <div
          className={twMerge(
            "modal-panel drawer-sheet flex h-full w-full min-w-0 flex-col border-s border-gray-200 bg-white pb-[env(safe-area-inset-bottom)] text-gray-700 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300",
            className,
          )}
        >
          <header className="modal-header relative flex flex-none items-center justify-between gap-4 overflow-hidden pt-[calc(1rem+env(safe-area-inset-top))] pb-4 ps-5 pe-3">
            <div className="min-w-0">
              <h2 id={titleId} className="text-xl/7 font-bold text-gray-900 dark:text-white">
                {title}
              </h2>
              {summary && <p className="text-xs text-gray-700 dark:text-white/75">{summary}</p>}
            </div>
            <button
              type="button"
              onClick={close}
              aria-label={`Close ${title}`}
              className="inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-gray-700 transition-colors hover:bg-black/5 hover:text-gray-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 pointer-coarse:size-11 dark:text-white/85 dark:hover:bg-white/12 dark:hover:text-white dark:focus-visible:ring-white"
            >
              <LuX className="size-5" aria-hidden={true} />
            </button>
          </header>
          <div className="modal-body min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
        </div>
      </div>
    </div>
  );
}
