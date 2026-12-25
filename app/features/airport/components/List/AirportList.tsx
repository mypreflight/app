import React from "react";
import { AirportListRow } from "~/features/airport/components/List/AirportListRow";
import { airportListLayout } from "~/features/airport/components/List/airportListLayout";
import type { ListedAirport } from "~/features/airport/model/airport.model";
import { RecordList } from "~/shared/ui/List/RecordList";

type Props = {
  airports: ListedAirport[];
  loading: boolean;
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  onEnrich: (airport: ListedAirport) => void;
};

export function AirportList({ airports, loading, page, totalPages, onPageChange, onEnrich }: Props) {
  return (
    <RecordList
      layout={airportListLayout}
      loading={loading}
      page={page}
      totalPages={totalPages}
      onPageChange={onPageChange}
    >
      {airports.map((airport) => (
        <AirportListRow key={airport.id} airport={airport} onEnrich={onEnrich} />
      ))}
    </RecordList>
  );
}
