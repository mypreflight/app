import { LuArrowRight, LuTriangleAlert } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { useCurrentTrackingView } from "~/features/flight/hooks/useTrackingView";
import { BriefingDocument } from "~/features/flight/model/briefingDocument.model";
import type { ClosureBlock } from "~/features/flight/model/flightClosure.model";
import { trackFlightPath } from "~/features/flight/model/mapper/trackingView.mapper";

const CLOSURE_WARNINGS: Record<ClosureBlock, { message: string; link: string; document: BriefingDocument }> = {
  delay: {
    message: "Settle the delay report before closing this flight.",
    link: "Open delay report",
    document: BriefingDocument.Delay,
  },
  emergency: {
    message: "Resolve the active emergency before closing this flight.",
    link: "Open emergencies",
    document: BriefingDocument.Emergencies,
  },
};

type PanelLinkProps = {
  to: string;
  className?: string;
  children: string;
};

export function PanelLink({ to, className, children }: PanelLinkProps) {
  return (
    <Link
      to={to}
      viewTransition
      className={twMerge(
        "group inline-flex w-fit items-center gap-1.5 rounded-sm text-xs font-bold text-gray-700 hover:text-gray-900 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 pointer-coarse:-my-3.5 pointer-coarse:py-3.5 dark:text-gray-200 dark:hover:text-white",
        className,
      )}
    >
      {children}
      <LuArrowRight
        className="size-3 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
        aria-hidden={true}
      />
    </Link>
  );
}

type ClosureWarningProps = {
  flightId: string;
  block: ClosureBlock;
};

export function ClosureWarning({ flightId, block }: ClosureWarningProps) {
  const warning = CLOSURE_WARNINGS[block];
  const view = useCurrentTrackingView();

  return (
    <div className="mt-2 flex flex-col gap-1.5 text-sm">
      <p className="flex items-start gap-2 font-semibold text-amber-700 dark:text-amber-400">
        <LuTriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden={true} />
        <span>{warning.message}</span>
      </p>
      <PanelLink to={trackFlightPath(flightId, view, warning.document)} className="ms-6">
        {warning.link}
      </PanelLink>
    </div>
  );
}
