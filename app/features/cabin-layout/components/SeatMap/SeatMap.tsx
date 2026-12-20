import React, { useId, useMemo, useState } from "react";
import { CabinDescriptions } from "~/features/cabin-layout/components/SeatMap/CabinDescriptions";
import { CabinDiagram } from "~/features/cabin-layout/components/SeatMap/CabinDiagram";
import { DeckSwitcher } from "~/features/cabin-layout/components/SeatMap/DeckSwitcher";
import { SeatLegend } from "~/features/cabin-layout/components/SeatMap/SeatLegend";
import { SeatTable } from "~/features/cabin-layout/components/SeatMap/SeatTable";
import type { CabinOrientation } from "~/features/cabin-layout/model/cabinFrame.model";
import type { CabinClass, CabinSeatMap, Deck } from "~/features/cabin-layout/model/cabinLayout.model";
import {
  minimumScale,
  widestAcross,
  widestFrame,
} from "~/features/cabin-layout/model/calculation/cabinFrame.calculation";
import { isPositionedDeck } from "~/features/cabin-layout/model/calculation/seatPosition.calculation";
import { cabinClassMode, ratingMode } from "~/features/cabin-layout/model/mapper/seatAppearance.mapper";
import type { SeatMode } from "~/features/cabin-layout/model/seatAppearance.model";
import type { SeatAddress } from "~/features/cabin-layout/model/seatIndex.model";
import { toHuman } from "~/i18n/translate";
import { BlurReveal } from "~/shared/ui/Display/BlurReveal";
import { FieldLabel } from "~/shared/ui/Display/FieldLabel";
import { FilterChoice } from "~/shared/ui/Filter/FilterChoice";
import { FilterInput } from "~/shared/ui/Filter/FilterInput";

type Props = {
  seatMap: CabinSeatMap;
  mode?: SeatMode;
  diagramOnly?: boolean;
  orientation?: CabinOrientation;
  highlighted?: SeatAddress | null;
  revealHighlighted?: boolean;
  onSeatHover?: (seat: SeatAddress | null) => void;
};

const TABLE_PREVIEW_HEIGHT = 120;
const CABINS_PREVIEW_HEIGHT = 100;

const CHOICES = [
  { key: "cabin", label: "By cabin", mode: cabinClassMode },
  { key: "rating", label: "By rating", mode: ratingMode },
];

export function SeatMap({
  seatMap,
  mode,
  diagramOnly = false,
  orientation = "horizontal",
  highlighted = null,
  revealHighlighted = false,
  onSeatHover,
}: Props) {
  const [selectedDeck, setSelectedDeck] = useState<Deck>(seatMap.decks[0].deck);
  const [followed, setFollowed] = useState(highlighted);
  const [choice, setChoice] = useState(CHOICES[0].key);
  const [isTableOpen, setIsTableOpen] = useState(false);
  const [areCabinsOpen, setAreCabinsOpen] = useState(false);
  const [spotlit, setSpotlit] = useState<CabinClass | null>(null);
  const [seatQuery, setSeatQuery] = useState("");
  const summaryId = useId();
  const tableId = useId();

  const deck = seatMap.decks.find((entry) => entry.deck === selectedDeck) ?? seatMap.decks[0];
  const activeMode = mode ?? (CHOICES.find((entry) => entry.key === choice) ?? CHOICES[0]).mode;

  function selectDeck(next: Deck) {
    setSpotlit(null);
    setSeatQuery("");
    setSelectedDeck(next);
  }

  if (highlighted !== followed) {
    setFollowed(highlighted);
    if (
      revealHighlighted &&
      highlighted !== null &&
      highlighted.deck !== selectedDeck &&
      seatMap.decks.some((entry) => entry.deck === highlighted.deck)
    ) {
      selectDeck(highlighted.deck);
    }
  }

  function closeCabins() {
    setSpotlit(null);
    setAreCabinsOpen(false);
  }

  const drawnDecks = useMemo(() => seatMap.decks.filter(isPositionedDeck), [seatMap.decks]);
  const basis = useMemo(
    () => (orientation === "vertical" ? widestAcross(drawnDecks) : widestFrame(drawnDecks)),
    [drawnDecks, orientation],
  );
  const minScale = useMemo(() => minimumScale(drawnDecks), [drawnDecks]);

  return (
    <div className="flex flex-col gap-4">
      {(seatMap.decks.length > 1 || mode === undefined) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {seatMap.decks.length > 1 ? (
            <DeckSwitcher decks={seatMap.decks} selected={deck.deck} onSelect={selectDeck} />
          ) : (
            <span />
          )}
          {mode === undefined && (
            <div className="flex gap-1.5">
              {CHOICES.map((entry) => (
                <FilterChoice
                  key={entry.key}
                  label={entry.label}
                  isSelected={entry.key === choice}
                  onSelect={() => setChoice(entry.key)}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {isPositionedDeck(deck) ? (
        <>
          <CabinDiagram
            key={deck.deck}
            deck={deck}
            basis={basis}
            minScale={minScale}
            mode={activeMode}
            spotlit={areCabinsOpen ? spotlit : null}
            describedBy={diagramOnly ? undefined : summaryId}
            orientation={orientation}
            highlighted={highlighted?.deck === deck.deck ? highlighted.designator : null}
            revealHighlighted={revealHighlighted}
            onSeatHover={
              onSeatHover && ((designator) => onSeatHover(designator === null ? null : { deck: deck.deck, designator }))
            }
          />

          <SeatLegend seats={deck.seats} deck={deck.deck} mode={activeMode} />
        </>
      ) : (
        <p className="rounded-lg bg-gray-50 px-4 py-6 text-center text-sm text-gray-500 dark:bg-gray-800 dark:text-gray-400">
          AeroLOPA no longer publishes where these seats are, so the {toHuman.cabinLayout.deck(deck.deck)} can't be
          drawn.{!diagramOnly && " Every seat is under Available seats."}
        </p>
      )}

      {!diagramOnly && (
        <>
          <section className="flex flex-col gap-2">
            <FieldLabel>Available cabins</FieldLabel>
            <BlurReveal
              expanded={areCabinsOpen}
              onExpand={() => setAreCabinsOpen(true)}
              onCollapse={closeCabins}
              label={`Show the cabins of the ${toHuman.cabinLayout.deck(deck.deck)}`}
              overlayLabel="See all cabins"
              collapseLabel="Hide cabins"
              previewHeight={CABINS_PREVIEW_HEIGHT}
              contentClassName="px-1.5"
            >
              <CabinDescriptions key={deck.deck} deck={deck} onActiveChange={setSpotlit} />
            </BlurReveal>
          </section>

          <section className="flex flex-col gap-2">
            <FieldLabel>Available seats</FieldLabel>
            <p id={summaryId} className="sr-only">
              The available seats list carries every seat of this deck with its cabin, rating, window position and
              comments — the same information the diagram carries.
            </p>
            {isTableOpen && (
              <div className="w-full sm:w-56">
                <FilterInput value={seatQuery} onChange={setSeatQuery} placeholder="Search seat number" />
              </div>
            )}

            <BlurReveal
              expanded={isTableOpen}
              onExpand={() => setIsTableOpen(true)}
              onCollapse={() => {
                setIsTableOpen(false);
                setSeatQuery("");
              }}
              label={`Show all ${deck.seatCount} seats of the ${toHuman.cabinLayout.deck(deck.deck)}`}
              overlayLabel="See all seats"
              collapseLabel="Hide seats"
              previewHeight={TABLE_PREVIEW_HEIGHT}
              contentClassName="px-1.5"
            >
              <SeatTable deck={deck} id={tableId} query={seatQuery} />
            </BlurReveal>
          </section>
        </>
      )}
    </div>
  );
}
