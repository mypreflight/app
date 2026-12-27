import { BriefingDocument } from "~/features/flight/model/briefingDocument.model";

const RETIRED_DOCUMENTS: ReadonlyMap<string, BriefingDocument> = new Map([["cabin", BriefingDocument.Pil]]);

export function findBriefingDocument(value: string | null | undefined): BriefingDocument | null {
  const current = Object.values(BriefingDocument).find((document) => document === value);

  return current ?? RETIRED_DOCUMENTS.get(value ?? "") ?? null;
}
