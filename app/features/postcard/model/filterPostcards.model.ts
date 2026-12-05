import { PostcardStatus } from "~/features/postcard/model/postcard.model";

export const UNSETTLED: PostcardStatus[] = [PostcardStatus.Failed, PostcardStatus.Pending];

export type PostcardFilters = {
  search: string;
  country: string;
  statuses: PostcardStatus[];
};
