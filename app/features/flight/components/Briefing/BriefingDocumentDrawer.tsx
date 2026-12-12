import React, { type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { LuX } from "react-icons/lu";
import { twMerge } from "tailwind-merge";

export type DrawerWidth = "content" | "document" | "split" | "wide";

const EXIT_MS = 200;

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
  const [closing, setClosing] = useState(false);

  const fallbackRef = useRef(returnFocusTo);
  fallbackRef.current = returnFocusTo;

  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const close = useCallback(() => setClosing(true), []);

  useEffect(() => {
    if (!closing) {
      return;
    }

    const timer = window.setTimeout(() => onCloseRef.current(), EXIT_MS);

    return () => window.clearTimeout(timer);
  }, [closing]);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.focus({ preventScroll: true });

    return () => {
      focusTarget(opener, fallbackRef.current)?.focus({ preventScroll: true });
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

  return (
    <>
      <div
        aria-hidden={true}
        onClick={close}
        data-drawer-closing={closing ? "" : undefined}
        className="modal-scrim drawer-scrim fixed inset-0 z-40"
      />
      <div
        ref={panelRef}
        role="dialog"
        data-drawer-closing={closing ? "" : undefined}
        aria-modal={true}
        aria-labelledby={titleId}
        tabIndex={-1}
        className={twMerge(
          "drawer-panel fixed inset-y-0 end-0 z-40 flex w-full flex-col border-s border-gray-200 bg-white pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-gray-700 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300",
          WIDTHS[width],
          className,
        )}
      >
        <header className="flex items-center justify-between gap-3 border-b border-gray-200 px-5 py-3 dark:border-gray-800">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-bold text-gray-900 dark:text-white">
              {title}
            </h2>
            {summary && <p className="text-xs text-gray-500 dark:text-gray-400">{summary}</p>}
          </div>
          <button
            type="button"
            onClick={close}
            aria-label={`Close ${title}`}
            className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-gray-200 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 pointer-coarse:size-11 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
          >
            <LuX className="size-4" aria-hidden={true} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">{children}</div>
      </div>
    </>
  );
}
