import { Badge } from "flowbite-react";
import React, { useId, useState } from "react";
import { LuArrowRight, LuChevronDown } from "react-icons/lu";
import { notamSeverity } from "~/features/notam/model/calculation/notamQcode.calculation";
import { toNotamSegments } from "~/features/notam/model/mapper/notamEmphasis.mapper";
import { decodeQcode } from "~/features/notam/model/mapper/notamQcode.mapper";
import { formatRawNotam } from "~/features/notam/model/mapper/notamRaw.mapper";
import { type Notam, NotamSeverity } from "~/features/notam/model/notam.model";
import { useBroughtIntoView } from "~/shared/hooks/useBroughtIntoView";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { FormattedIcaoTime } from "~/shared/ui/Date/FormattedIcaoTime";
import { FieldLabel } from "~/shared/ui/Display/FieldLabel";

type Props = {
  notam: Notam;
  /** Set when the reader asked for this NOTAM; a new value brings it into view again. */
  askedFor?: string | null;
};

type NotamValidityProps = Pick<Props, "notam">;

function severityBadgeColor(severity: NotamSeverity): string {
  switch (severity) {
    case NotamSeverity.OutOfService:
      return "failure";
    case NotamSeverity.Limited:
      return "warning";
    case NotamSeverity.Advisory:
      return "gray";
  }
}

export function NotamRecord({ notam, askedFor = null }: Props) {
  const recordRef = useBroughtIntoView(askedFor);
  const [showRaw, setShowRaw] = useState(false);
  const rawId = useId();

  return (
    <article
      ref={recordRef}
      tabIndex={-1}
      aria-label={`NOTAM ${notam.notamId}`}
      className={`@container overflow-hidden rounded-xl border bg-white outline-none dark:bg-gray-900 ${askedFor === null ? "border-gray-200 dark:border-gray-800" : "border-indigo-500 ring-1 ring-indigo-500"}`}
    >
      <header className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-gray-200 bg-gray-50 px-3 py-1 @md:py-1.5 dark:border-gray-800 dark:bg-gray-950">
        <div className="flex min-w-0 items-center gap-2">
          <span className="font-mono text-xs font-bold text-gray-900 @md:text-sm dark:text-white">{notam.notamId}</span>
          <span aria-hidden className="hidden text-gray-500 @md:inline dark:text-gray-400">
            ·
          </span>
          <FieldLabel className="hidden truncate @md:block">{notam.nrc}</FieldLabel>
        </div>
        <Badge
          color={severityBadgeColor(notamSeverity(notam.qcode))}
          size="xs"
          className="max-w-full whitespace-normal px-1.5 text-2xs @md:px-2 @md:text-xs"
        >
          {decodeQcode(notam.qcodeSubject, notam.qcodeStatus)}
        </Badge>
      </header>

      <p className="break-words px-3 py-1.5 font-mono text-xs leading-normal text-gray-800 @md:py-2 @md:text-sm @md:leading-relaxed dark:text-gray-200">
        {toNotamSegments(notam.html, notam.text).map((segment) =>
          segment.emphasized ? (
            <strong key={segment.offset} className="font-bold text-gray-900 dark:text-white">
              {segment.text}
            </strong>
          ) : (
            <React.Fragment key={segment.offset}>{segment.text}</React.Fragment>
          ),
        )}
      </p>

      <footer className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-gray-200 px-3 py-0.5 @md:py-1.5 dark:border-gray-800">
        <NotamValidity notam={notam} />
        <button
          type="button"
          onClick={() => setShowRaw(!showRaw)}
          aria-expanded={showRaw}
          aria-controls={rawId}
          aria-label={`Raw NOTAM ${notam.notamId}`}
          className="-me-1.75 flex cursor-pointer items-center gap-1 rounded-md px-1 py-0.5 text-2xs font-bold uppercase @md:text-xs tracking-wider text-gray-500 transition-colors hover:text-indigo-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500 dark:text-gray-400 dark:hover:text-indigo-400"
        >
          Raw
          <LuChevronDown
            aria-hidden
            className={`size-3 transition-transform duration-200 motion-reduce:transition-none ${showRaw ? "rotate-180" : ""}`}
          />
        </button>
      </footer>

      {showRaw && (
        <pre
          id={rawId}
          className="animate-in fade-in slide-in-from-top-1 overflow-x-auto border-t border-gray-200 bg-gray-50 px-3 py-2 font-mono text-xs leading-relaxed text-gray-700 duration-200 motion-reduce:animate-none dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300"
        >
          {formatRawNotam(notam.raw)}
        </pre>
      )}
    </article>
  );
}

function NotamValidity({ notam }: NotamValidityProps) {
  const effective = new Date(notam.dateEffective);
  const expire = notam.dateExpire ? new Date(notam.dateExpire) : null;
  const amended = new Date(notam.dateModified);
  const isAmended = amended.getTime() > new Date(notam.dateCreated).getTime();

  return (
    <span className="flex flex-wrap items-center gap-x-1.5 text-2xs text-gray-500 @md:text-xs dark:text-gray-400">
      <IcaoTimestamp date={effective} />
      <LuArrowRight aria-hidden className="size-3 shrink-0" />
      {expire ? (
        <IcaoTimestamp date={expire} />
      ) : (
        <span className="font-mono font-bold text-gray-700 dark:text-gray-300">PERM</span>
      )}
      {isAmended && (
        <>
          <span aria-hidden>·</span>
          <span>
            amended <IcaoTimestamp date={amended} />
          </span>
        </>
      )}
    </span>
  );
}

type IcaoTimestampProps = {
  date: Date;
};

function IcaoTimestamp({ date }: IcaoTimestampProps) {
  return (
    <span className="text-gray-700 dark:text-gray-300">
      <FormattedIcaoDate date={date} /> <FormattedIcaoTime date={date} />
    </span>
  );
}
