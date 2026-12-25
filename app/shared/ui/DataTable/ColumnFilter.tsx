import { Button } from "flowbite-react";
import React, {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { LuChevronDown } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { useFloatingPanel } from "~/shared/hooks/useFloatingPanel";
import {
  COLUMN_HEADER,
  COLUMN_HEADER_CONTROL,
  COLUMN_KEY,
  COLUMN_VALUE,
  COLUMN_VALUE_ACTIVE,
  COLUMN_VALUE_RESTING,
} from "~/shared/ui/DataTable/columnHeaderLayout";

const GAP = 8;
const LEAST_HEIGHT = 240;
const FOCUSABLE = "button:not(:disabled):not([tabindex='-1']), input:not(:disabled):not([tabindex='-1'])";

type PanelPosition = {
  left: number;
  top?: number;
  bottom?: number;
  maxHeight: number;
};

type Props = {
  label: string;
  restingValue: string;
  value: string | null;
  hint: string;
  width?: number;
  onClear: () => void;
  children: ReactNode;
};

function positionUnder(trigger: HTMLElement, width: number): PanelPosition {
  const rect = trigger.getBoundingClientRect();
  const left = Math.max(GAP, Math.min(rect.left, window.innerWidth - Math.min(width, window.innerWidth) - GAP));
  const below = window.innerHeight - rect.bottom - 2 * GAP;
  const above = rect.top - 2 * GAP;

  return below >= LEAST_HEIGHT || below >= above
    ? { left, top: rect.bottom + GAP / 2, maxHeight: below }
    : { left, bottom: window.innerHeight - rect.top + GAP / 2, maxHeight: above };
}

function focusableIn(panel: HTMLElement | null): HTMLElement[] {
  return Array.from(panel?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []);
}

export function ColumnFilter({ label, restingValue, value, hint, width = 304, onClear, children }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<PanelPosition>({ left: 0, top: 0, maxHeight: LEAST_HEIGHT });
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const { isRendered, panelProps } = useFloatingPanel(isOpen, panelRef);

  const closeAndFocusTrigger = useCallback(() => {
    setIsOpen(false);
    triggerRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const reposition = () => {
      if (triggerRef.current) setPosition(positionUnder(triggerRef.current, width));
    };
    const onPointerDown = ({ target }: MouseEvent) => {
      if (triggerRef.current?.contains(target as Node) || panelRef.current?.contains(target as Node)) return;
      setIsOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAndFocusTrigger();
    };

    focusableIn(panelRef.current)[0]?.focus({ preventScroll: true });
    window.addEventListener("resize", reposition);
    window.addEventListener("scroll", reposition, true);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("resize", reposition);
      window.removeEventListener("scroll", reposition, true);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, width, closeAndFocusTrigger]);

  const toggle = () => {
    if (!isOpen && triggerRef.current) setPosition(positionUnder(triggerRef.current, width));
    setIsOpen(!isOpen);
  };

  const leaveWithTab = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;

    const controls = focusableIn(panelRef.current);
    const boundary = event.shiftKey ? controls[0] : controls[controls.length - 1];
    if (document.activeElement !== boundary) return;

    event.preventDefault();
    closeAndFocusTrigger();
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? panelId : undefined}
        onClick={toggle}
        className={twMerge(COLUMN_HEADER, COLUMN_HEADER_CONTROL, isOpen && "bg-indigo-50 dark:bg-indigo-950/60")}
      >
        <span className={COLUMN_KEY}>{label}</span>
        <span className="flex min-w-0 items-center justify-between gap-1">
          <span className={twMerge(COLUMN_VALUE, value === null ? COLUMN_VALUE_RESTING : COLUMN_VALUE_ACTIVE)}>
            {value ?? restingValue}
          </span>
          <LuChevronDown className="size-3.5 shrink-0 text-gray-500 dark:text-gray-400" aria-hidden={true} />
        </span>
      </button>

      {isRendered &&
        createPortal(
          <div
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-label={`Filter by ${label.toLowerCase()}`}
            onKeyDown={leaveWithTab}
            style={{ ...position, width, maxWidth: `calc(100vw - ${2 * GAP}px)` }}
            className="floating-panel fixed z-40 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-3 text-sm text-gray-700 shadow-lg dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
            {...panelProps}
          >
            {children}
            <div className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-200 pt-3 dark:border-gray-800">
              <span className="text-xs text-gray-500 dark:text-gray-400">{hint}</span>
              <Button color="light" size="xs" disabled={value === null} onClick={onClear}>
                Clear
              </Button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
