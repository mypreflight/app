import { LIST_MOST_IN_VIEW, LivePanelMode, SUMMARY_ABOVE_IN_VIEW } from "~/features/live-map/model/liveMap.model";

export function initialPanelMode(inView: number): LivePanelMode {
  return inView > LIST_MOST_IN_VIEW ? LivePanelMode.Summary : LivePanelMode.List;
}

export function panelModeAfterMove(current: LivePanelMode, inView: number): LivePanelMode {
  if (current === LivePanelMode.List && inView > SUMMARY_ABOVE_IN_VIEW) {
    return LivePanelMode.Summary;
  }

  if (current === LivePanelMode.Summary && inView <= LIST_MOST_IN_VIEW) {
    return LivePanelMode.List;
  }

  return current;
}

export function panelModeAfterPoll(current: LivePanelMode, inView: number): LivePanelMode {
  return current === LivePanelMode.List && inView > SUMMARY_ABOVE_IN_VIEW ? LivePanelMode.Summary : current;
}
