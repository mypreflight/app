import { useCallback, useState } from "react";
import type { OsmChangeStatus, OsmProposedChange } from "~/features/airport/model/airport.model";
import {
  changesWithStatus,
  deselectChanges,
  keysSelectedAtFirst,
  selectChanges,
} from "~/features/airport/model/calculation/osmProposal.calculation";

export type OsmSelection = {
  keys: ReadonlySet<string>;
  toggle: (change: OsmProposedChange) => void;
  selectStatus: (status: OsmChangeStatus, select: boolean) => void;
};

type PullSelection = {
  pullNumber: number;
  keys: ReadonlySet<string>;
};

export function useOsmSelection(changes: OsmProposedChange[], pullNumber: number): OsmSelection {
  const [state, setState] = useState<PullSelection | null>(null);
  const keys = state?.pullNumber === pullNumber ? state.keys : keysSelectedAtFirst(changes);

  const replace = useCallback(
    (next: (current: ReadonlySet<string>) => ReadonlySet<string>) => {
      setState((current) => ({
        pullNumber,
        keys: next(current?.pullNumber === pullNumber ? current.keys : keysSelectedAtFirst(changes)),
      }));
    },
    [changes, pullNumber],
  );

  const toggle = useCallback(
    (change: OsmProposedChange) => {
      replace((current) =>
        current.has(change.key)
          ? deselectChanges(changes, current, [change.key])
          : selectChanges(changes, current, [change.key]),
      );
    },
    [changes, replace],
  );

  const selectStatus = useCallback(
    (status: OsmChangeStatus, select: boolean) => {
      const targeted = changesWithStatus(changes, status).map((change) => change.key);
      replace((current) =>
        select ? selectChanges(changes, current, targeted) : deselectChanges(changes, current, targeted),
      );
    },
    [changes, replace],
  );

  return { keys, toggle, selectStatus };
}
