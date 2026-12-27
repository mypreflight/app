const JUST_TOUCHED_MS = 8000;

/** How long a report the pilot sent may take to come back as the flight's next status. */
const OWN_REPORT_MS = 15_000;

const OPEN_DIALOG = '[role="dialog"]';

let touchedAt = Number.NEGATIVE_INFINITY;
let reportedAt = Number.NEGATIVE_INFINITY;

export function noteTouch(): void {
  touchedAt = performance.now();
}

/** The pilot moves the flight on themselves, so the view may follow at once. */
export function expectNextView(): void {
  reportedAt = performance.now();
}

/** Whether the page may move to the flight's next view by itself, or has to ask first. */
export function mayMoveView(): boolean {
  const now = performance.now();

  if (now - reportedAt < OWN_REPORT_MS) {
    return true;
  }

  return now - touchedAt >= JUST_TOUCHED_MS && document.querySelector(OPEN_DIALOG) === null;
}
