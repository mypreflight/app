import { expect, userEvent, waitFor, within } from "storybook/test";

const ENTRANCE_TIMEOUT_MS = 3000;
const FIELDS = "input, textarea, select";

export async function openedDialog(canvasElement: HTMLElement, name?: string | RegExp) {
  const page = canvasElement.ownerDocument;
  const dialog = await within(page.body).findByRole("dialog", name === undefined ? {} : { name });
  await waitFor(() => expect(dialog.contains(page.activeElement)).toBe(true), { timeout: ENTRANCE_TIMEOUT_MS });
  await focusSettled(page);
  finishMotion(dialog.parentElement === null || dialog.parentElement === page.body ? dialog : dialog.parentElement);

  return within(dialog);
}

function finishMotion(element: Element) {
  for (const animation of element.getAnimations({ subtree: true })) {
    if (animation.effect?.getComputedTiming().endTime !== Number.POSITIVE_INFINITY) {
      animation.finish();
    }
  }
}

async function focusSettled(page: Document) {
  let focused: Element | null;
  do {
    focused = page.activeElement;
    await nextFrame(page);
  } while (page.activeElement !== focused);
}

function nextFrame(page: Document) {
  return new Promise((resolve) => page.defaultView?.requestAnimationFrame(resolve) ?? setTimeout(resolve, 16));
}

export async function dialogClosed(canvasElement: HTMLElement) {
  const body = within(canvasElement.ownerDocument.body);

  await waitFor(() => expect(body.queryByRole("dialog")).toBeNull(), { timeout: ENTRANCE_TIMEOUT_MS });
}

export async function pressConfirmShortcut(canvasElement: HTMLElement) {
  const page = canvasElement.ownerDocument;
  const dialog = page.activeElement?.closest<HTMLElement>('[role="dialog"]') ?? within(page.body).getByRole("dialog");
  const title = page.getElementById(dialog.getAttribute("aria-labelledby") ?? "");

  await userEvent.click(title ?? dialog);
  await expect(dialog.contains(page.activeElement)).toBe(true);
  await expect(page.activeElement?.matches(FIELDS)).toBe(false);

  await userEvent.keyboard("{Meta>}{Enter}{/Meta}");
}
