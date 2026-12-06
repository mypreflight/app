import { useState } from "react";
import type { LoadsheetVariant } from "~/features/flight/components/FuelAndLoadsheet/VariantSwitch";
import type { FlightLoadsheet, Loadsheets } from "~/features/flight/model/flight.model";

type Choice = { finalId: string; variant: LoadsheetVariant };

export type LoadsheetSelection = {
  variant: LoadsheetVariant;
  loadsheet: FlightLoadsheet | null;
  choose: (variant: LoadsheetVariant) => void;
};

export function useLoadsheetVariant(
  { preliminary, final }: Loadsheets,
  initial: LoadsheetVariant = "final",
): LoadsheetSelection {
  const [choice, setChoice] = useState<Choice | null>(final === null ? null : { finalId: final.id, variant: initial });
  const variant: LoadsheetVariant =
    final === null ? "preliminary" : choice?.finalId === final.id ? choice.variant : "final";

  const choose = (next: LoadsheetVariant) => {
    if (final !== null) {
      setChoice({ finalId: final.id, variant: next });
    }
  };

  return { variant, loadsheet: variant === "final" ? final : preliminary, choose };
}
