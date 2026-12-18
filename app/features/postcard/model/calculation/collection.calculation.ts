import { type CollectedPostcard, type MyPostcard, PostcardStatus } from "~/features/postcard/model/postcard.model";

function hasArt(postcard: MyPostcard): postcard is CollectedPostcard {
  return postcard.status === PostcardStatus.Ready && postcard.imageUrl !== null;
}

function awardedAt(postcard: CollectedPostcard): number {
  return new Date(postcard.awardedAt).getTime();
}

export function collected(postcards: MyPostcard[]): CollectedPostcard[] {
  return postcards.filter(hasArt).sort((left, right) => awardedAt(right) - awardedAt(left));
}

export function neverSeen(postcards: CollectedPostcard[]): CollectedPostcard[] {
  return postcards.filter(({ seenAt }) => seenAt === null).sort((left, right) => awardedAt(left) - awardedAt(right));
}

export function collectionNumber(collection: CollectedPostcard[], id: string): number {
  const index = collection.findIndex((postcard) => postcard.id === id);

  return index === -1 ? collection.length : collection.length - index;
}

export function onDisplay(collection: CollectedPostcard[], hidden: ReadonlySet<string>): CollectedPostcard[] {
  return collection.filter(({ id, seenAt }) => seenAt !== null && !hidden.has(id));
}
