import { LivePhase } from "~/features/live-map/model/liveMap.model";

export function translateLivePhase(phase: LivePhase): string {
  const phases: Record<LivePhase, string> = {
    [LivePhase.AtTheGate]: "At the gate",
    [LivePhase.TaxiingOut]: "Taxiing out",
    [LivePhase.InTheAir]: "In the air",
    [LivePhase.TaxiingIn]: "Taxiing in",
  };

  return phases[phase];
}
