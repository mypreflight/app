import type { ReactNode } from "react";
import { CabinClass, type CabinSeat, type Deck } from "~/features/cabin-layout/model/cabinLayout.model";

export type SeatAppearance = {
  fill: string;
  label: string;
};

export type SeatResolver = (seat: CabinSeat, deck: Deck) => SeatAppearance;

export type SeatLegendEntry = {
  key: string;
  label: string;
  fill: string;
};

export type SeatMode = {
  resolve: SeatResolver;
  legend: (seats: CabinSeat[], deck: Deck) => SeatLegendEntry[];
  tooltip?: (seat: CabinSeat, deck: Deck) => ReactNode;
};

export enum SeatCondition {
  Blocked = "blocked",
  CrewRest = "crew_rest",
  Unbookable = "unbookable",
}

export const CABIN_ORDER: CabinClass[] = [
  CabinClass.First,
  CabinClass.Business,
  CabinClass.PremiumEconomy,
  CabinClass.Economy,
];

export const CABIN_SHORT_LABELS: Record<CabinClass, string> = {
  [CabinClass.First]: "First",
  [CabinClass.Business]: "Business",
  [CabinClass.PremiumEconomy]: "Premium",
  [CabinClass.Economy]: "Economy",
};

export const CABIN_FILLS: Record<CabinClass, string> = {
  [CabinClass.First]: "bg-indigo-800 border-indigo-900 dark:bg-indigo-200 dark:border-indigo-100",
  [CabinClass.Business]: "bg-indigo-600 border-indigo-800 dark:bg-indigo-400 dark:border-indigo-200",
  [CabinClass.PremiumEconomy]: "bg-indigo-400 border-indigo-600 dark:bg-indigo-600 dark:border-indigo-400",
  [CabinClass.Economy]: "bg-indigo-200 border-indigo-400 dark:bg-indigo-800 dark:border-indigo-600",
};

export const CONDITION_LABELS: Record<SeatCondition, string> = {
  [SeatCondition.Blocked]: "Blocked",
  [SeatCondition.CrewRest]: "Crew rest",
  [SeatCondition.Unbookable]: "Not bookable",
};
