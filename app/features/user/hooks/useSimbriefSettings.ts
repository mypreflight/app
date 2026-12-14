import { useEffect, useRef, useState } from "react";
import { describeMessageSettingSaveFailure } from "~/features/auth/model/mapper/discordFailure.mapper";
import type { SimbriefSettingsResponse } from "~/features/user/request";
import { useApi } from "~/shared/api/useApi";

export type SimbriefSettingsControl = {
  settings: SimbriefSettingsResponse | null;
  loadFailed: boolean;
  saveFailure: string | null;
  changeRefusal: (refused: boolean) => void;
};

export function useSimbriefSettings(): SimbriefSettingsControl {
  const { userService } = useApi();
  const [settings, setSettings] = useState<SimbriefSettingsResponse | null>(null);
  const [loadFailed, setLoadFailed] = useState<boolean>(false);
  const [saveFailure, setSaveFailure] = useState<string | null>(null);
  const confirmed = useRef<SimbriefSettingsResponse | null>(null);
  const saves = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    let active = true;

    userService
      .fetchSimbriefSettings()
      .then((current) => {
        if (active) {
          confirmed.current = current;
          setSettings(current);
        }
      })
      .catch(() => {
        if (active) {
          setLoadFailed(true);
        }
      });

    return () => {
      active = false;
    };
  }, [userService]);

  function changeRefusal(refused: boolean) {
    setSettings((current) => current && { ...current, refusePlansAboveSeatCapacity: refused });
    setSaveFailure(null);

    saves.current = saves.current
      .then(() => userService.updateSimbriefSettings({ refusePlansAboveSeatCapacity: refused }))
      .then((saved) => {
        confirmed.current = saved;
      })
      .catch((reason) => {
        setSettings((current) => current && confirmed.current && { ...current, ...confirmed.current });
        setSaveFailure(describeMessageSettingSaveFailure(reason));
      });
  }

  return { settings, loadFailed, saveFailure, changeRefusal };
}
