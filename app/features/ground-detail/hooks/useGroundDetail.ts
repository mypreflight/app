import { useCallback, useEffect, useRef, useState } from "react";
import { useOsmPull } from "~/features/airport/hooks/useOsmPull";
import { type Airport, type OsmPullRun, OsmPullStatus } from "~/features/airport/model/airport.model";
import { describeOsmPullFailure, describeOsmStartFailure } from "~/features/airport/model/mapper/osmFailure.mapper";
import type { CorrectableGroundDetail, GroundDetailPullState } from "~/features/ground-detail/model/groundDetail.model";
import { useApi } from "~/shared/api/useApi";

export enum GroundDetailLoad {
  Loading = "loading",
  Failed = "failed",
  Ready = "ready",
}

export type GroundDetailSource = {
  load: GroundDetailLoad;
  detail: CorrectableGroundDetail | null;
  run: OsmPullRun | null;
  isStarting: boolean;
  readError: string | null;
  read: () => Promise<void>;
  reload: () => Promise<void>;
  retry: () => Promise<void>;
};

export function useGroundDetail({ id, icaoCode }: Pick<Airport, "id" | "icaoCode">): GroundDetailSource {
  const { groundDetailService } = useApi();
  const [load, setLoad] = useState(GroundDetailLoad.Loading);
  const [detail, setDetail] = useState<CorrectableGroundDetail | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [readError, setReadError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setDetail(await groundDetailService.fetchByAirport(id));
  }, [groundDetailService, id]);

  const settle = (state: GroundDetailPullState) => {
    if (state.status === OsmPullStatus.Failed || state.stored === null) {
      setReadError(describeOsmPullFailure(state, icaoCode));
      return;
    }

    reload().catch(() => setLoad(GroundDetailLoad.Failed));
  };

  const fetchPull = useCallback(() => groundDetailService.fetchPull(id), [groundDetailService, id]);
  const { run, follow } = useOsmPull(fetchPull, settle);

  const open = useCallback(async () => {
    setLoad(GroundDetailLoad.Loading);

    try {
      const state = await fetchPull();
      if (state.stored !== null) {
        await reload();
      }
      if (state.status === OsmPullStatus.Pulling) {
        follow(state);
      }
      setLoad(GroundDetailLoad.Ready);
    } catch {
      setLoad(GroundDetailLoad.Failed);
    }
  }, [fetchPull, follow, reload]);

  const openedFor = useRef<string | null>(null);

  useEffect(() => {
    if (openedFor.current === id) {
      return;
    }
    openedFor.current = id;
    open();
  }, [id, open]);

  const read = async () => {
    setIsStarting(true);
    setReadError(null);

    try {
      follow(await groundDetailService.startPull(id));
    } catch (failure) {
      setReadError(describeOsmStartFailure(failure));
    } finally {
      setIsStarting(false);
    }
  };

  return { load, detail, run, isStarting, readError, read, reload, retry: open };
}
