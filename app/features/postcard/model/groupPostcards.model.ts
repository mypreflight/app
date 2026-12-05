import type { PlacedPostcard } from "~/features/postcard/model/postcard.model";

export const ELSEWHERE = "elsewhere";

export type CountryGroup = {
  code: string;
  name: string;
  postcards: PlacedPostcard[];
  failedCount: number;
};

export type ContinentSummary = {
  key: string;
  name: string;
  postcardCount: number;
  failedCount: number;
};
