import { TabItem, Tabs } from "flowbite-react";
import React from "react";
import { useSearchParams } from "react-router";
import { DelayTable } from "~/features/delay/components/Table/DelayTable";
import { useDelayReviews } from "~/features/delay/hooks/useDelayReviews";
import type { DelayRequestStatusFilter } from "~/features/delay/request";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { LoadFailedState } from "~/shared/ui/Display/LoadFailedState";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";
import { LoadingData } from "~/shared/ui/Table/LoadingStates/LoadingData";

type ReviewTab = {
  status: DelayRequestStatusFilter;
  label: string;
  emptyMessage: string;
};

const TABS: ReviewTab[] = [
  { status: "pending", label: "To review", emptyMessage: "No delay reports are awaiting review." },
  { status: "settled", label: "Reviewed", emptyMessage: "No reviewed delays yet." },
];

export default function DelaysWorklistRoute() {
  usePageTitle("Delay reviews");

  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.find(({ status }) => status === searchParams.get("status")) ?? TABS[0];
  const { reviews, hasFailed, retry } = useDelayReviews(tab.status);

  return (
    <>
      <PageHeader title="Delay reviews" />
      <Tabs
        key={tab.status}
        variant="underline"
        onActiveTabChange={(index) => setSearchParams({ status: TABS[index].status })}
      >
        {TABS.map(({ status, label }) => (
          <TabItem key={status} active={status === tab.status} title={label} />
        ))}
      </Tabs>
      {hasFailed && <LoadFailedState title="Delay reviews could not be retrieved." onRetry={retry} />}
      {!hasFailed && reviews === null && <LoadingData />}
      {!hasFailed && reviews !== null && <DelayTable reviews={reviews} emptyMessage={tab.emptyMessage} />}
    </>
  );
}
