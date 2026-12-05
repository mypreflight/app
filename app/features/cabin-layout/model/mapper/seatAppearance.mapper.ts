import { SeatRating } from "~/features/cabin-layout/model/cabinLayout.model";
import { CABIN_FILLS, CABIN_ORDER, type SeatMode } from "~/features/cabin-layout/model/seatAppearance.model";
import { toHuman } from "~/i18n/translate";

const RATING_ORDER: SeatRating[] = [SeatRating.Green, SeatRating.Yellow, SeatRating.Red];

const RATING_FILLS: Record<SeatRating, string> = {
  [SeatRating.Green]: "bg-emerald-500 border-emerald-800 dark:bg-emerald-400 dark:border-emerald-200",
  [SeatRating.Yellow]: "bg-amber-400 border-amber-700 border-dashed dark:bg-amber-300 dark:border-amber-100",
  [SeatRating.Red]: "bg-rose-500 border-2 border-rose-900 dark:bg-rose-400 dark:border-rose-200",
};

const UNRATED_FILL = "bg-gray-100 border-dotted border-gray-500 dark:bg-gray-700 dark:border-gray-400";

const UNRATED_LABEL = "Not rated";

export const cabinClassMode: SeatMode = {
  resolve: (seat) => ({
    fill: CABIN_FILLS[seat.cabin],
    label: toHuman.cabinLayout.cabinClass(seat.cabin),
  }),
  legend: (seats) => {
    const present = new Set(seats.map((seat) => seat.cabin));
    return CABIN_ORDER.filter((cabin) => present.has(cabin)).map((cabin) => ({
      key: cabin,
      label: toHuman.cabinLayout.cabinClass(cabin),
      fill: CABIN_FILLS[cabin],
    }));
  },
};

export const ratingMode: SeatMode = {
  resolve: (seat) =>
    seat.rating === null
      ? { fill: UNRATED_FILL, label: UNRATED_LABEL }
      : { fill: RATING_FILLS[seat.rating], label: toHuman.cabinLayout.seatRating(seat.rating) },
  legend: (seats) => {
    const present = new Set(seats.map((seat) => seat.rating));
    const rated = RATING_ORDER.filter((rating) => present.has(rating)).map((rating) => ({
      key: rating,
      label: toHuman.cabinLayout.seatRating(rating),
      fill: RATING_FILLS[rating],
    }));

    return present.has(null) ? [...rated, { key: "unrated", label: UNRATED_LABEL, fill: UNRATED_FILL }] : rated;
  },
};
