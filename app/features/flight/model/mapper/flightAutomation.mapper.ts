import type { AutomationState } from "~/features/flight/model/flightAutomation.model";

export function manualReportLabel(state: AutomationState): string {
  return `Manually report ${state.subject}`;
}
