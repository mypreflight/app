import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { LuSettings } from "react-icons/lu";
import { twMerge } from "tailwind-merge";
import { PanelLink } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/ClosureWarning";
import { ConditionList } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/ConditionList";
import type { AutomaticStep } from "~/features/flight/components/Dashboard/Tracking/FlightProgressControl/useNextStep";
import type { AutomationCondition } from "~/features/flight/model/flightAutomation.model";
import { gsxSettingsPath } from "~/features/user/model/gsxSettings.model";

const PANEL_WIDTH = 288;
const PANEL_GAP = 8;
const EDGE_GAP = 12;

type Props = {
  automatic: AutomaticStep;
  conditions: AutomationCondition[];
  className?: string;
  /** The button that reports the step by hand. */
  children: ReactNode;
};

function sentence(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** For the day the Transponder or GSX misses something: what they see now, and the report by hand. */
export function TroubleshootMenu({ automatic, conditions, className, children }: Props) {
  const [anchor, setAnchor] = useState<DOMRect | null>(null);
  const cog = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const isOpen = anchor !== null;
  const question = `${sentence(automatic.subject)} not detected?`;

  useEffect(() => {
    if (!isOpen) return;
    const close = () => setAnchor(null);
    const closeOutside = ({ target }: PointerEvent) => {
      if (!panel.current?.contains(target as Node) && !cog.current?.contains(target as Node)) close();
    };
    const closeOnEscape = ({ key }: KeyboardEvent) => {
      if (key !== "Escape") return;
      close();
      cog.current?.focus();
    };
    const closeOnScroll = ({ target }: Event) => {
      if (!panel.current?.contains(target as Node)) close();
    };
    panel.current?.querySelector("button")?.focus({ preventScroll: true });
    window.addEventListener("pointerdown", closeOutside, true);
    window.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", closeOnScroll, true);

    return () => {
      window.removeEventListener("pointerdown", closeOutside, true);
      window.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", closeOnScroll, true);
    };
  }, [isOpen]);

  return (
    <>
      <button
        ref={cog}
        type="button"
        aria-label={`Troubleshoot ${automatic.subject} detection`}
        aria-expanded={isOpen}
        aria-controls={panelId}
        title="Troubleshoot"
        onClick={() => setAnchor(isOpen ? null : (cog.current?.getBoundingClientRect() ?? null))}
        className={twMerge(
          "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-gray-500 transition-colors hover:bg-gray-200/70 hover:text-gray-900 focus-visible:outline-2 focus-visible:outline-indigo-500 aria-expanded:bg-gray-200/70 aria-expanded:text-gray-900 pointer-coarse:size-11 dark:text-gray-400 dark:hover:bg-gray-700 dark:hover:text-white dark:aria-expanded:bg-gray-700 dark:aria-expanded:text-white",
          className,
        )}
      >
        <LuSettings aria-hidden={true} className="size-4.5" />
      </button>
      {createPortal(
        // Hidden rather than gone while closed: the report's own dialog belongs to the button inside.
        // biome-ignore lint/a11y/useAriaPropsSupportedByRole: the label comes with the dialog role, both only while open
        <div
          ref={panel}
          id={panelId}
          role={isOpen ? "dialog" : undefined}
          aria-label={isOpen ? question : undefined}
          hidden={!isOpen}
          style={{
            width: PANEL_WIDTH,
            top: (anchor?.bottom ?? 0) + PANEL_GAP,
            left: Math.max(EDGE_GAP, (anchor?.right ?? 0) - PANEL_WIDTH),
          }}
          className="fixed z-40 flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-lg [&[hidden]]:hidden dark:border-gray-700 dark:bg-gray-900"
        >
          <p className="text-sm font-semibold text-gray-900 dark:text-white">{question}</p>
          {conditions.length > 0 && <ConditionList conditions={conditions} />}
          {/* biome-ignore lint/a11y/noStaticElementInteractions: closes behind the button inside, which is the control */}
          {/* biome-ignore lint/a11y/useKeyWithClickEvents: a key press on the button inside arrives as a click */}
          <div className="*:w-full" onClick={() => setAnchor(null)}>
            {children}
          </div>
          {automatic.watcher === "gsx" && <PanelLink to={gsxSettingsPath}>GSX integration setup</PanelLink>}
        </div>,
        document.body,
      )}
    </>
  );
}
