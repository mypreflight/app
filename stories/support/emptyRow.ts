import { expect, waitFor, within } from "storybook/test";

export async function expectEmptyRow(canvasElement: HTMLElement, title: string) {
  const shown = await within(canvasElement).findByText(title);
  await waitFor(() => expect(shown).toBeVisible());
}
