import { OsmChangeStatus, type OsmProposedChange, OsmResource } from "~/features/airport/model/airport.model";
import { allOsmResources } from "~/features/airport/model/calculation/airport.calculation";
import type { OsmResourceGroup } from "~/features/airport/model/osmProposal.model";

const STATUS_ORDER: OsmChangeStatus[] = [
  OsmChangeStatus.Added,
  OsmChangeStatus.Updated,
  OsmChangeStatus.Removed,
  OsmChangeStatus.NotChanged,
];

export function writesRecords(change: OsmProposedChange): boolean {
  return change.status !== OsmChangeStatus.NotChanged;
}

export function groupProposalByResource(changes: OsmProposedChange[]): OsmResourceGroup[] {
  return allOsmResources()
    .map((resource) => {
      const owned = changes
        .filter((change) => change.resource === resource)
        .sort((left, right) => STATUS_ORDER.indexOf(left.status) - STATUS_ORDER.indexOf(right.status));

      return {
        resource,
        changes: owned,
        writingCount: owned.filter(writesRecords).length,
      };
    })
    .filter((group) => group.changes.length > 0);
}

function indexByKey(changes: OsmProposedChange[]): Map<string, OsmProposedChange> {
  return new Map(changes.map((change) => [change.key, change]));
}

function collectRequirements(index: Map<string, OsmProposedChange>, key: string, collected: Set<string>): void {
  for (const required of index.get(key)?.requires ?? []) {
    if (collected.has(required) || !index.has(required)) {
      continue;
    }
    collected.add(required);
    collectRequirements(index, required, collected);
  }
}

function collectDependents(changes: OsmProposedChange[], dropped: Set<string>): Set<string> {
  const dependents = new Set(dropped);
  let expanded = true;

  while (expanded) {
    expanded = false;
    for (const change of changes) {
      if (dependents.has(change.key)) {
        continue;
      }
      if (change.requires.some((required) => dependents.has(required))) {
        dependents.add(change.key);
        expanded = true;
      }
    }
  }

  return dependents;
}

export function selectChanges(
  changes: OsmProposedChange[],
  selected: ReadonlySet<string>,
  keys: string[],
): Set<string> {
  const index = indexByKey(changes);
  const next = new Set(selected);

  for (const key of keys) {
    const change = index.get(key);
    if (change === undefined || !writesRecords(change)) {
      continue;
    }
    next.add(key);
    const requirements = new Set<string>();
    collectRequirements(index, key, requirements);
    for (const requirement of requirements) {
      next.add(requirement);
    }
  }

  return next;
}

export function deselectChanges(
  changes: OsmProposedChange[],
  selected: ReadonlySet<string>,
  keys: string[],
): Set<string> {
  const dropped = collectDependents(changes, new Set(keys));
  return new Set([...selected].filter((key) => !dropped.has(key)));
}

export function changesWithStatus(changes: OsmProposedChange[], status: OsmChangeStatus): OsmProposedChange[] {
  return changes.filter((change) => change.status === status);
}

export function keysSelectedAtFirst(changes: OsmProposedChange[]): Set<string> {
  return new Set(
    changes
      .filter((change) => change.resource === OsmResource.GroundDetail && writesRecords(change))
      .map((change) => change.key),
  );
}
