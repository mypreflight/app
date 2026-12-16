import { Button } from "flowbite-react";
import React, { useMemo, useRef, useState } from "react";
import { FaTriangleExclamation } from "react-icons/fa6";
import { LuChevronRight } from "react-icons/lu";
import { Link } from "react-router";
import { twMerge } from "tailwind-merge";
import { EnvelopeCeremony } from "~/features/postcard/components/Ceremony/EnvelopeCeremony";
import { PostcardStack } from "~/features/postcard/components/Dashboard/PostcardStack";
import { PostcardsBoxLoader } from "~/features/postcard/components/Dashboard/PostcardsBoxLoader";
import { usePostcards } from "~/features/postcard/hooks/usePostcards";
import { onDisplay } from "~/features/postcard/model/calculation/collection.calculation";
import type { CollectedPostcard } from "~/features/postcard/model/postcard.model";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { ProgressBar } from "~/shared/ui/Display/ProgressBar";
import { Container } from "~/shared/ui/Layout/Container";
import { TilePlaceholder } from "~/shared/ui/Layout/TilePlaceholder";
import {
  TINTED_CARD,
  TINTED_FIGURE,
  TINTED_FOOTER,
  TINTED_MUTED,
  TINTED_OPENER,
  TINTED_TITLE,
} from "~/shared/ui/Layout/tintedCardLayout";

const NAMED_AT_MOST = 3;
const NOTHING_HIDDEN: ReadonlySet<string> = new Set();
const SLOT_TILT = "rotate(4deg)";

function citiesWaiting(waiting: CollectedPostcard[]): string {
  const named = waiting.slice(0, NAMED_AT_MOST).map(({ city }) => city.name);
  const unnamed = waiting.length - named.length;

  return unnamed > 0 ? `${named.join(" · ")} and ${unnamed} more` : named.join(" · ");
}

function envelopeLabel(waiting: CollectedPostcard[]): string {
  const [first] = waiting;

  return waiting.length === 1 && first !== undefined
    ? `Open the new postcard from ${first.city.name}`
    : `Open ${waiting.length} new postcards`;
}

type CollectedSummaryProps = {
  latest: CollectedPostcard | undefined;
  count: number;
  total: number;
};

function CollectedSummary({ latest, count, total }: CollectedSummaryProps) {
  const toGo = Math.max(0, total - count);

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      {latest === undefined ? (
        <div className="flex flex-col gap-0.5">
          <span className="text-base font-bold text-gray-900 dark:text-white">No postcards yet</span>
          <span className={TINTED_MUTED}>The cities you reach send you a postcard.</span>
        </div>
      ) : (
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className={TINTED_MUTED}>Most recent</span>
          <span className="truncate text-lg font-bold text-gray-900 dark:text-white">{latest.city.name}</span>
          <span className={twMerge(TINTED_MUTED, "truncate")}>
            {latest.country.name} ·{" "}
            <span className="font-mono">
              <FormattedIcaoDate date={new Date(latest.awardedAt)} />
            </span>
          </span>
        </div>
      )}
      <div className="flex flex-col gap-1.5">
        <ProgressBar label="Cities collected" percent={total === 0 ? 0 : Math.round((count / total) * 100)} />
        <span className={TINTED_MUTED}>
          <span className={twMerge(TINTED_FIGURE, "text-xs")}>{toGo.toLocaleString("en-US")}</span>{" "}
          {toGo === 1 ? "city" : "cities"} to go
        </span>
      </div>
    </div>
  );
}

type WaitingSummaryProps = {
  waiting: CollectedPostcard[];
  onOpen: () => void;
};

function WaitingSummary({ waiting, onOpen }: WaitingSummaryProps) {
  const [first] = waiting;

  return (
    <div className="flex min-w-0 flex-1 flex-col items-start gap-3.5">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-base font-bold text-gray-900 dark:text-white">
          {waiting.length === 1 ? "New postcard awaits" : `${waiting.length} new postcards await`}
        </span>
        <span className={twMerge(TINTED_MUTED, "line-clamp-2")}>
          {waiting.length === 1 && first !== undefined
            ? `Your first visit to ${first.city.name}`
            : citiesWaiting(waiting)}
        </span>
      </div>
      <Button color="alternative" size="sm" className="relative z-[1]" onClick={onOpen}>
        Open
      </Button>
    </div>
  );
}

export function PostcardsBox() {
  const { collection, failed, total, waiting, acknowledge } = usePostcards();
  const [ceremony, setCeremony] = useState<CollectedPostcard[] | null>(null);
  const slotRef = useRef<HTMLDivElement>(null);
  const envelopeRef = useRef<HTMLButtonElement>(null);
  const hidden = useMemo(
    () => (ceremony === null ? NOTHING_HIDDEN : new Set(ceremony.map(({ id }) => id))),
    [ceremony],
  );

  if (collection === null && failed) {
    return (
      <Container padding="spacious" className={TINTED_CARD}>
        <h2 className={TINTED_TITLE}>Postcards</h2>
        <TilePlaceholder
          icon={FaTriangleExclamation}
          hint="Your postcards could not be loaded. Reload the page to try again."
        />
      </Container>
    );
  }

  if (collection === null) {
    return <PostcardsBoxLoader />;
  }

  const displayed = onDisplay(collection, hidden);
  const isWaiting = waiting.length > 0 && ceremony === null;
  const open = () => setCeremony(waiting);
  const landed = () => {
    setCeremony(null);
    if (!prefersReducedMotion()) {
      slotRef.current?.animate(
        [
          { transform: `${SLOT_TILT} scale(1.06)` },
          { transform: `${SLOT_TILT} scale(0.98)`, offset: 0.5 },
          { transform: `${SLOT_TILT} scale(1)` },
        ],
        { duration: 380, easing: "ease-out" },
      );
    }
  };

  return (
    <>
      <Container padding="spacious" className={TINTED_CARD}>
        <div className="flex items-baseline justify-between gap-3">
          <h2 className={TINTED_TITLE}>Postcards</h2>
          <span className={TINTED_MUTED}>
            <span className={twMerge(TINTED_FIGURE, "text-xs")}>{displayed.length}</span> of{" "}
            <span className={twMerge(TINTED_FIGURE, "text-xs")}>{total}</span> cities
          </span>
        </div>

        <div className="flex min-w-0 flex-1 items-center gap-4">
          <PostcardStack
            front={displayed[0] ?? null}
            middle={displayed[1] ?? null}
            envelope={waiting.length > 0 ? envelopeLabel(waiting) : null}
            envelopeHidden={ceremony !== null}
            onOpen={open}
            slotRef={slotRef}
            envelopeRef={envelopeRef}
          />
          {isWaiting ? (
            <WaitingSummary waiting={waiting} onOpen={open} />
          ) : (
            <CollectedSummary latest={displayed[0]} count={displayed.length} total={total} />
          )}
        </div>

        <div className={TINTED_FOOTER}>
          <Link to="/my-postcards" viewTransition className={TINTED_OPENER}>
            Collection
            <LuChevronRight className="size-3.5" aria-hidden={true} />
          </Link>
        </div>
      </Container>

      {ceremony !== null && (
        <EnvelopeCeremony
          postcards={ceremony}
          collection={collection}
          total={total}
          origin={envelopeRef}
          landing={slotRef}
          close={landed}
          onPresented={acknowledge}
        />
      )}
    </>
  );
}
