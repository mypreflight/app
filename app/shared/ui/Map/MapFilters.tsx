import {
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { LuSlidersHorizontal } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { useFloatingPanel } from "~/shared/hooks/useFloatingPanel";
import { MapRoundButton } from "~/shared/ui/Map/MapControl";

/** The panel's widths, `w-59` as on MyPreflight Maps and `w-88`. */
const WIDTH_PX = 236;
const WIDE_PX = 352;
/** From the panel to its button, as on MyPreflight Maps. */
const GAP = 10;
const EDGE = 8;

/** What draws a map. A press on it leaves the panel open, so its effect can be seen. */
const MAP_SURFACE = ".leaflet-container, .maplibregl-map";

function tabbableControls(container: HTMLElement | null): HTMLElement[] {
  return Array.from(
    container?.querySelectorAll<HTMLElement>("button:not(:disabled), input[type=checkbox]:not(:disabled), a[href]") ??
      [],
  );
}

type PanelPosition = {
  left: number;
  top?: number;
  bottom?: number;
  maxHeight?: number;
};

type Props = {
  className?: string;
  /** Three tiles in a row rather than two. */
  isWide?: boolean;
  /** Stands under the button; the panel is level with its foot. */
  zoom?: ReactNode;
  children: ReactNode;
};

/** The filters of MyPreflight Maps on any map: a round button over the zoom, and their panel beside it. */
export function MapFilters({ className, isWide = false, zoom, children }: Props) {
  const [open, setOpen] = useState(false);
  const [portalTarget, setPortalTarget] = useState<Element | null>(null);
  const [position, setPosition] = useState<PanelPosition>({ left: 0, bottom: 0 });
  const cornerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const { isRendered, panelProps } = useFloatingPanel(open, panelRef);

  const closeAndFocusButton = useCallback(() => {
    setOpen(false);
    buttonRef.current?.focus();
  }, []);

  const updatePosition = useCallback(() => {
    const corner = cornerRef.current;
    if (corner === null) return;

    const { left, right, top, bottom } = corner.getBoundingClientRect();
    if (bottom < 0 || top > window.innerHeight) {
      setOpen(false);
      return;
    }

    const width = Math.min(isWide ? WIDE_PX : WIDTH_PX, window.innerWidth - EDGE * 2);
    const hasRoomBeside = left - GAP - width >= EDGE;
    const start = Math.max(EDGE, (hasRoomBeside ? left - GAP : right) - width);
    if (bottom < window.innerHeight / 2) {
      const head = hasRoomBeside ? top : bottom + GAP;
      setPosition({ left: start, top: head, maxHeight: window.innerHeight - head - EDGE });
      return;
    }
    const foot = hasRoomBeside ? bottom : top - GAP;
    setPosition({ left: start, bottom: window.innerHeight - foot, maxHeight: foot - EDGE });
  }, [isWide]);

  useEffect(() => {
    if (!open) return;

    updatePosition();

    const onPointerDown = ({ target }: MouseEvent) => {
      if (!(target instanceof Element)) return;
      if (cornerRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      if (target.closest(MAP_SURFACE) === null) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeAndFocusButton();
    };

    window.addEventListener("resize", updatePosition);
    window.addEventListener("scroll", updatePosition, true);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", updatePosition);
      window.removeEventListener("scroll", updatePosition, true);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, updatePosition, closeAndFocusButton]);

  useEffect(() => {
    if (open && portalTarget !== null) tabbableControls(panelRef.current)[0]?.focus();
  }, [open, portalTarget]);

  // The panel's own Escape: a dialog the map is in stays open.
  const onEscape = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape" || !open) return;
    event.preventDefault();
    closeAndFocusButton();
  };

  const onPanelKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    onEscape(event);
    if (event.key !== "Tab") return;
    const controls = tabbableControls(panelRef.current);
    const boundary = event.shiftKey ? controls[0] : controls[controls.length - 1];
    if (document.activeElement !== boundary) return;
    event.preventDefault();
    closeAndFocusButton();
  };

  const toggle = () => {
    if (!open) {
      updatePosition();
      // An open dialog lies above the whole page, so the panel has to be inside it.
      setPortalTarget(cornerRef.current?.closest("dialog") ?? document.fullscreenElement ?? document.body);
    }
    setOpen((previous) => !previous);
  };

  return (
    <div ref={cornerRef} className={twMerge("flex w-fit flex-col items-center gap-2", className)}>
      <MapRoundButton
        ref={buttonRef}
        aria-label="Filters"
        title="Filters"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={toggle}
        onKeyDown={onEscape}
      >
        <LuSlidersHorizontal aria-hidden />
      </MapRoundButton>
      {zoom}
      {isRendered &&
        portalTarget !== null &&
        createPortal(
          <div
            {...panelProps}
            ref={panelRef}
            id={panelId}
            role="dialog"
            aria-label="Filters"
            onKeyDown={onPanelKeyDown}
            style={position}
            className={twMerge(
              "floating-panel fixed z-[1000] flex w-59 max-w-[calc(100vw-1rem)] flex-col gap-3 overflow-y-auto overscroll-contain rounded-[1.75rem] border border-gray-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-900",
              isWide && "w-88",
            )}
          >
            <h2 className="mx-1.5 mt-0.5 -mb-0.5 text-[0.9375rem]/5 font-semibold text-gray-900 dark:text-white">
              Filters
            </h2>
            {children}
          </div>,
          portalTarget,
        )}
    </div>
  );
}
