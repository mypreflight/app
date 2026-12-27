import { expect, userEvent, waitFor, within } from "storybook/test";
import { openedDialog } from "./modal";

const PANEL = "Filters";

export async function openedMapFilters(canvasElement: HTMLElement) {
  await userEvent.click(within(canvasElement).getByRole("button", { name: PANEL }));

  return openedDialog(canvasElement, PANEL);
}

export async function closeMapFilters(canvasElement: HTMLElement) {
  await userEvent.keyboard("{Escape}");
  await waitFor(() =>
    expect(within(canvasElement.ownerDocument.body).queryByRole("dialog", { name: PANEL, hidden: true })).toBeNull(),
  );
}

export async function turnOffOnMap(canvasElement: HTMLElement, layers: string[]) {
  await setOnMap(canvasElement, layers, false);
}

export async function turnOnOnMap(canvasElement: HTMLElement, layers: string[]) {
  await setOnMap(canvasElement, layers, true);
}

async function setOnMap(canvasElement: HTMLElement, layers: string[], isOn: boolean) {
  const filters = await openedMapFilters(canvasElement);
  for (const name of layers) {
    const layer = filters.getByRole("checkbox", { name });
    await expect((layer as HTMLInputElement).checked).toBe(!isOn);
    await userEvent.click(layer);
    await expect((layer as HTMLInputElement).checked).toBe(isOn);
  }
  await closeMapFilters(canvasElement);
}
