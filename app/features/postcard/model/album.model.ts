export enum PostcardOrder {
  Newest = "newest",
  Country = "country",
}

export enum PrintSource {
  Hero = "hero",
  Wall = "wall",
}

export type OpenedPrint = {
  id: string;
  source: PrintSource;
};

export const PRINT_TILTS = [-1.2, 0.9, -0.5, 1.3, -0.9, 0.6];

export const ALBUM_QUERY_PARAM = "q";

export const ALBUM_ORDER_PARAM = "order";
