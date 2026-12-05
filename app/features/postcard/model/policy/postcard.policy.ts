import { PostcardStatus } from "~/features/postcard/model/postcard.model";

export function canRedrawPostcard(status: PostcardStatus): boolean {
  return status !== PostcardStatus.Pending;
}
