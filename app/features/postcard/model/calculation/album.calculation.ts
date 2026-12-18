import { PostcardOrder, PRINT_TILTS } from "~/features/postcard/model/album.model";
import type { CollectedPostcard } from "~/features/postcard/model/postcard.model";
import { foldForSearch } from "~/shared/lib/textFilter";

export function matchingSearch(postcards: CollectedPostcard[], query: string): CollectedPostcard[] {
  const folded = foldForSearch(query);

  if (folded === "") {
    return postcards;
  }

  return postcards.filter(
    ({ city, country }) => foldForSearch(city.name).includes(folded) || foldForSearch(country.name).includes(folded),
  );
}

export function inOrder(postcards: CollectedPostcard[], order: PostcardOrder): CollectedPostcard[] {
  if (order === PostcardOrder.Newest) {
    return postcards;
  }

  return [...postcards].sort(
    (left, right) =>
      left.country.name.localeCompare(right.country.name) || left.city.name.localeCompare(right.city.name),
  );
}

export function printTilt(id: string): number {
  let hash = 0;

  for (const character of id) {
    hash = (Math.imul(hash, 31) + character.charCodeAt(0)) | 0;
  }

  return PRINT_TILTS[Math.abs(hash) % PRINT_TILTS.length] ?? 0;
}

export function browsedTo(
  shown: CollectedPostcard[],
  opened: CollectedPostcard,
  step: number,
): CollectedPostcard | undefined {
  const sequence = shown.some(({ id }) => id === opened.id) ? shown : [opened, ...shown];
  const at = sequence.findIndex(({ id }) => id === opened.id);

  return sequence[(at + step + sequence.length) % sequence.length];
}

export function canBrowse(shown: CollectedPostcard[], opened: CollectedPostcard): boolean {
  return shown.some(({ id }) => id !== opened.id);
}

export function citiesToGo(collected: number, total: number): number {
  return Math.max(0, total - collected);
}
