import { useEffect } from "react";
import { type SkyPhase, skyPhaseAt } from "~/shared/lib/skyPhase";

const SKY_PHASES: SkyPhase[] = ["dawn", "day", "dusk", "night"];

let skyTimezone: string | null = null;

function localTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone;
}

export function isSkyPhase(value: string | undefined): value is SkyPhase {
  return SKY_PHASES.includes(value as SkyPhase);
}

export function modalSkyPhase(): SkyPhase {
  return skyPhaseAt(skyTimezone ?? localTimezone());
}

export function useModalSkyTimezone(timezone: string | null | undefined): void {
  useEffect(() => {
    if (!timezone) {
      return;
    }

    skyTimezone = timezone;
    return () => {
      if (skyTimezone === timezone) {
        skyTimezone = null;
      }
    };
  }, [timezone]);
}
