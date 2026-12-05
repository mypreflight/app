import React from "react";
import { notamsImportedAt } from "~/features/notam/model/calculation/notamImport.calculation";
import type { Notam } from "~/features/notam/model/notam.model";
import { LastLoadedAt } from "~/shared/ui/Date/LastLoadedAt";

type Props = {
  notams: Notam[] | null;
};

export function NotamsImportedAt({ notams }: Props) {
  const importedAt = notamsImportedAt(notams);
  if (importedAt === null) return null;

  return <LastLoadedAt at={importedAt} label="Imported" />;
}
