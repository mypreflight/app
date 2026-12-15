export type SkyPhase = "dawn" | "day" | "dusk" | "night";

export function skyPhaseAt(timezone: string, at: Date = new Date()): SkyPhase {
  let hour = at.getHours();

  try {
    hour = Number(
      new Intl.DateTimeFormat("en-GB", { timeZone: timezone, hour: "numeric", hourCycle: "h23" }).format(at),
    );
  } catch {
    hour = at.getHours();
  }

  if (hour >= 5 && hour < 8) {
    return "dawn";
  }

  if (hour >= 8 && hour < 17) {
    return "day";
  }

  if (hour >= 17 && hour < 21) {
    return "dusk";
  }

  return "night";
}
