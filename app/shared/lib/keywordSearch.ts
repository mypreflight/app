import { plain } from "~/shared/lib/plainText";

/** Marks don't count, so "lodz" finds Łódź. */
export function matchesKeywords(keywords: string[], query: string): boolean {
  return keywords.some((keyword) => plain(keyword).includes(plain(query)));
}

export function keywordRank(keywords: string[], query: string): number {
  const normalized = keywords.map(plain);
  const wanted = plain(query);
  if (normalized.some((keyword) => keyword === wanted)) {
    return 0;
  }
  if (normalized.some((keyword) => keyword.startsWith(wanted))) {
    return 1;
  }
  return 2;
}
