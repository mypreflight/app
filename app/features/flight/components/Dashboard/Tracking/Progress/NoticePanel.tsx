import type { ReactNode } from "react";
import type { IconType } from "react-icons";
import { LuX } from "react-icons/lu";

type NoticeTone = "info" | "warning" | "neutral";

const toneClasses: Record<NoticeTone, { container: string; header: string; body: string }> = {
  info: {
    container: "border-sky-200 bg-sky-50 dark:border-sky-500/30 dark:bg-sky-500/10",
    header: "text-sky-800 dark:text-sky-300",
    body: "text-gray-700 dark:text-gray-200",
  },
  warning: {
    container: "border-amber-300 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10",
    header: "text-amber-800 dark:text-amber-300",
    body: "text-gray-700 dark:text-gray-200",
  },
  neutral: {
    container: "border-gray-200 bg-gray-50 dark:border-gray-500/30 dark:bg-gray-500/10",
    header: "text-gray-700 dark:text-gray-200",
    body: "text-gray-600 dark:text-gray-300",
  },
};

type NoticePanelProps = {
  tone: NoticeTone;
  icon: IconType;
  title: string;
  description: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  onDismiss?: () => void;
};

export function NoticePanel({ tone, icon: Icon, title, description, children, action, onDismiss }: NoticePanelProps) {
  const classes = toneClasses[tone];
  return (
    <div className={`relative rounded-xl border p-3 ${onDismiss ? "pe-11" : ""} ${classes.container}`}>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={`Dismiss ${title}`}
          title="Dismiss"
          className="absolute end-1.5 top-1.5 z-10 flex size-8 cursor-pointer items-center justify-center rounded-lg text-gray-500 transition-colors hover:bg-gray-900/5 hover:text-gray-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 pointer-coarse:size-11 dark:text-gray-400 dark:hover:bg-white/10 dark:hover:text-white"
        >
          <LuX className="size-4" aria-hidden={true} />
        </button>
      )}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <div className={`flex items-center gap-2 text-sm font-bold ${classes.header}`}>
            <Icon size={15} aria-hidden={true} />
            {title}
          </div>
          <p className={`mt-1.5 text-sm ${classes.body}`}>{description}</p>
          {children && <div className="mt-2.5 flex flex-col gap-1.5">{children}</div>}
        </div>
        {action !== undefined && <div className="shrink-0">{action}</div>}
      </div>
    </div>
  );
}
