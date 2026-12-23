import { Label, Select, Spinner } from "flowbite-react";
import React, { useCallback, useMemo, useState } from "react";
import type { Airport } from "~/features/airport/model/airport.model";
import { GroundDetailEmptyState } from "~/features/ground-detail/components/GroundDetailEmptyState";
import { GroundDetailMap } from "~/features/ground-detail/components/GroundDetailMap";
import { GroundElementEditor } from "~/features/ground-detail/components/GroundElementEditor";
import { GroundElementList } from "~/features/ground-detail/components/GroundElementList";
import { GroundReadStatus } from "~/features/ground-detail/components/GroundReadStatus";
import { GroundDetailLoad, useGroundDetail } from "~/features/ground-detail/hooks/useGroundDetail";
import { useGroundMove } from "~/features/ground-detail/hooks/useGroundMove";
import { translateGroundSection } from "~/features/ground-detail/i18n";
import { GroundSection } from "~/features/ground-detail/model/groundDetail.model";
import { CORRECTED_VIEW, type GroundItem, type GroundView } from "~/features/ground-detail/model/groundItem.model";
import { toGroundItems } from "~/features/ground-detail/model/mapper/groundItems.mapper";
import type { Runway } from "~/features/runway";
import type { Terminal } from "~/features/terminal";
import { matchesFilter, normalizeFilter } from "~/shared/lib/textFilter";
import { LoadFailedState } from "~/shared/ui/Display/LoadFailedState";
import { FilterInput } from "~/shared/ui/Filter/FilterInput";
import { NoFilterMatchesState } from "~/shared/ui/Filter/NoFilterMatchesState";

type Props = {
  airport: Airport;
  runways: Runway[];
  terminals: Terminal[];
};

const NO_ITEMS: GroundItem[] = [];
const CORRECTED_TITLE = "Moved by hand";

function viewTitle(view: GroundView): string {
  return view === CORRECTED_VIEW ? CORRECTED_TITLE : translateGroundSection(view);
}

function isInView(item: GroundItem, view: GroundView): boolean {
  return view === CORRECTED_VIEW ? item.correction !== null : item.section === view;
}

export function GroundDetailPanel({ airport, runways, terminals }: Props) {
  const source = useGroundDetail(airport);
  const { detail } = source;
  const items = useMemo(() => (detail === null ? NO_ITEMS : toGroundItems(detail)), [detail]);
  const { selected, ...move } = useGroundMove(airport.id, items, source.reload);
  const [view, setView] = useState<GroundView>(GroundSection.Taxiways);
  const [filter, setFilter] = useState("");
  const [focus, setFocus] = useState<GroundItem | null>(null);

  const inView = useMemo(() => items.filter((item) => isInView(item, view)), [items, view]);
  const shown = useMemo(() => {
    const query = normalizeFilter(filter);
    return inView.filter(({ label, detail: facts, id }) => matchesFilter(query, label, facts, id));
  }, [inView, filter]);

  const { select } = move;
  const selectFromList = useCallback(
    (key: string) => {
      select(key);
      setFocus(items.find((item) => item.key === key) ?? null);
    },
    [select, items],
  );

  if (source.load === GroundDetailLoad.Loading) {
    return (
      <div className="flex justify-center py-16">
        <Spinner color="indigo" size="xl" aria-label="Loading ground detail" />
      </div>
    );
  }

  if (source.load === GroundDetailLoad.Failed) {
    return <LoadFailedState title="Ground detail could not be loaded" onRetry={source.retry} />;
  }

  if (detail === null) {
    return (
      <GroundDetailEmptyState
        run={source.run}
        isStarting={source.isStarting}
        error={source.readError}
        onRead={source.read}
      />
    );
  }

  const isLocked = move.isMoved || move.isSaving;
  const changeView = (next: GroundView) => {
    setView(next);
    setFilter("");
    move.select(null);
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(20rem,2fr)_3fr]">
      <div className="h-80 lg:sticky lg:top-0 lg:order-last lg:h-[40rem]">
        <GroundDetailMap
          airport={airport}
          runways={runways}
          terminals={terminals}
          items={items}
          shown={shown}
          title={viewTitle(view)}
          selected={selected}
          lines={move.lines}
          focus={focus}
          isLocked={isLocked}
          onPick={move.select}
          onMove={move.move}
        />
      </div>

      <div className="min-w-0 space-y-4">
        <GroundReadStatus
          pulledAt={detail.pulledAt}
          run={source.run}
          isStarting={source.isStarting}
          error={source.readError}
          onRead={source.read}
        />

        {selected === null ? (
          <p className="flex min-h-64 items-center justify-center rounded-xl bg-gray-50 px-6 text-center text-sm text-gray-500 dark:bg-gray-800 dark:text-gray-400">
            Pick an element on the map or in the list to move it.
          </p>
        ) : (
          <GroundElementEditor item={selected} move={move} />
        )}

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <Label htmlFor="ground-view" className="sr-only">
              Kind of element
            </Label>
            <Select
              id="ground-view"
              sizing="sm"
              value={view}
              disabled={isLocked}
              onChange={(event) => changeView(event.target.value as GroundView)}
            >
              {Object.values(GroundSection).map((section) => (
                <option key={section} value={section}>
                  {translateGroundSection(section)}
                </option>
              ))}
              <option value={CORRECTED_VIEW}>{CORRECTED_TITLE}</option>
            </Select>
          </div>
          <FilterInput value={filter} onChange={setFilter} placeholder="Filter by name" />
        </div>

        {shown.length > 0 && (
          <GroundElementList
            items={shown}
            selectedKey={selected?.key ?? null}
            isLocked={isLocked}
            onSelect={selectFromList}
          />
        )}
        {shown.length === 0 && filter !== "" && (
          <NoFilterMatchesState subject="elements" onClear={() => setFilter("")} />
        )}
        {shown.length === 0 && filter === "" && (
          <p className="rounded-xl bg-gray-50 px-4 py-6 text-center text-sm text-gray-500 dark:bg-gray-800 dark:text-gray-400">
            {view === CORRECTED_VIEW
              ? "Nothing at this airport has been moved by hand."
              : "OpenStreetMap maps none at this airport."}
          </p>
        )}
      </div>
    </div>
  );
}
