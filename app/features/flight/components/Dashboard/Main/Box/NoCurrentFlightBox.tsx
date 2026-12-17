import React from "react";
import { LuPlaneTakeoff } from "react-icons/lu";
import { CardHeader } from "~/shared/ui/Layout/CardHeader";
import { Container } from "~/shared/ui/Layout/Container";
import { EmptyState } from "~/shared/ui/Layout/EmptyState";

export function NoCurrentFlightBox() {
  return (
    <Container padding="condensed" className="hidden sm:flex" header={<CardHeader title="Current flight" />}>
      <EmptyState
        icon={LuPlaneTakeoff}
        title="No flight in progress"
        description="Each flight shows here from check-in until it closes."
        className="py-8"
      />
    </Container>
  );
}
