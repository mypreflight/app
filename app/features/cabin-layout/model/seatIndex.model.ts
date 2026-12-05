import type { Deck } from "~/features/cabin-layout/model/cabinLayout.model";

export type SeatAddress = {
  deck: Deck;
  designator: string;
};
