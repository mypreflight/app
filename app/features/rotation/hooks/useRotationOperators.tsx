import { useEffect, useMemo, useState } from "react";
import type { Operator } from "~/features/operator/model/operator.model";
import type { Rotation } from "~/features/rotation/model/rotation.model";
import { useApi } from "~/shared/api/useApi";

export function useRotationOperators(rotations: Rotation[]): ReadonlyMap<string, Operator> {
  const { operatorService } = useApi();
  const [operators, setOperators] = useState<ReadonlyMap<string, Operator>>(new Map());
  const operatorIds = useMemo(
    () => [...new Set(rotations.map((rotation) => rotation.operatorId))].sort().join(","),
    [rotations],
  );

  useEffect(() => {
    const ids = operatorIds === "" ? [] : operatorIds.split(",");
    let cancelled = false;

    Promise.all(ids.map((id) => operatorService.fetchById(id).catch(() => null))).then((found) => {
      if (cancelled) return;
      setOperators(new Map(found.flatMap((operator) => (operator === null ? [] : [[operator.id, operator]]))));
    });

    return () => {
      cancelled = true;
    };
  }, [operatorIds, operatorService]);

  return operators;
}
