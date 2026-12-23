import { useCallback, useState } from "react";
import { useToast } from "~/app-state/useToast";
import { sameLines } from "~/features/ground-detail/model/calculation/groundGeometry.calculation";
import type { GroundPosition } from "~/features/ground-detail/model/groundDetail.model";
import type { GroundItem } from "~/features/ground-detail/model/groundItem.model";
import { useApi } from "~/shared/api/useApi";

export type GroundMove = {
  selected: GroundItem | null;
  lines: GroundPosition[][];
  isMoved: boolean;
  isSaving: boolean;
  select: (key: string | null) => void;
  move: (lines: GroundPosition[][]) => void;
  putBack: () => void;
  cancel: () => void;
  save: () => Promise<void>;
  forget: () => Promise<void>;
};

const NO_LINES: GroundPosition[][] = [];
const SAVE_FAILED = "The position could not be saved. Try again.";
const REMOVE_FAILED = "The correction could not be removed. Try again.";

export function useGroundMove(airportId: string, items: GroundItem[], reload: () => Promise<void>): GroundMove {
  const { groundDetailService } = useApi();
  const { success, error } = useToast();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [draft, setDraft] = useState<GroundPosition[][] | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const select = useCallback((key: string | null) => {
    setSelectedKey(key);
    setDraft(null);
  }, []);

  const selected = items.find(({ key }) => key === selectedKey) ?? null;
  const isMoved = selected !== null && draft !== null && !sameLines(draft, selected.lines);

  const store = async (request: () => Promise<void>, done: string, failed: string) => {
    setIsSaving(true);

    try {
      await request();
      success(done);
      await reload();
      setDraft(null);
    } catch {
      error(failed);
    } finally {
      setIsSaving(false);
    }
  };

  const save = async () => {
    if (selected === null || draft === null) {
      return;
    }

    const { section, id, label, imported, correction } = selected;

    if (correction !== null && imported !== null && sameLines(draft, imported)) {
      await store(
        () => groundDetailService.removeCorrection(airportId, correction.id),
        `${label} is back where OpenStreetMap has it.`,
        SAVE_FAILED,
      );
      return;
    }

    await store(() => groundDetailService.correct(airportId, section, id, draft), `${label} moved.`, SAVE_FAILED);
  };

  const forget = async () => {
    const correction = selected?.correction;
    if (!correction) {
      return;
    }

    await store(
      () => groundDetailService.removeCorrection(airportId, correction.id),
      "Correction removed.",
      REMOVE_FAILED,
    );
  };

  return {
    selected,
    lines: draft ?? selected?.lines ?? NO_LINES,
    isMoved,
    isSaving,
    select,
    move: setDraft,
    putBack: () => setDraft(selected?.imported ?? null),
    cancel: () => setDraft(null),
    save,
    forget,
  };
}
