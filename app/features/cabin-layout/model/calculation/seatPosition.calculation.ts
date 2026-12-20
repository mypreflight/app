import type {
  CabinSeat,
  CabinSeatMap,
  CabinSeatMapDeck,
  PositionedDeck,
  PositionedSeat,
} from "~/features/cabin-layout/model/cabinLayout.model";

export function isPositioned(seat: CabinSeat): seat is PositionedSeat {
  return (
    seat.x !== null &&
    seat.y !== null &&
    seat.width !== null &&
    seat.height !== null &&
    seat.rotation !== null &&
    seat.reversed !== null
  );
}

export function isPositionedDeck(deck: CabinSeatMapDeck): deck is PositionedDeck {
  return deck.seats.every(isPositioned);
}

export function isDrawable(seatMap: CabinSeatMap): boolean {
  return seatMap.decks.every(isPositionedDeck);
}
