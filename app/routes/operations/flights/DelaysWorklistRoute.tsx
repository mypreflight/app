import { TabItem, Tabs } from "flowbite-react";
import React from "react";
import { useSearchParams } from "react-router";
import { DelayTable } from "~/features/delay/components/Table/DelayTable";
import { ReviewedClockIllustration } from "~/features/delay/components/Table/ReviewedClockIllustration";
import { useDelayReviews } from "~/features/delay/hooks/useDelayReviews";
import type { DelayRequestStatusFilter } from "~/features/delay/request";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import type { EmptyRow } from "~/shared/ui/DataTable/dataTable.model";
import { LoadFailedState } from "~/shared/ui/Display/LoadFailedState";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

type ReviewTab = {
  status: DelayRequestStatusFilter;
  label: string;
  emptyRow: EmptyRow;
};

const TABS: ReviewTab[] = [
  {
    status: "pending",
    label: "To review",
    emptyRow: {
      illustration: <ReviewedClockIllustration />,
      title: "Nothing to review",
      text: "A late flight waits here until every late minute has a reason you accepted.",
    },
  },
  {
    status: "settled",
    label: "Reviewed",
    emptyRow: {
      illustration: <ReviewedClockIllustration />,
      title: "No reviewed delays",
      text: "A delay moves here once every late minute has a reason you accepted.",
    },
  },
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
      {!hasFailed && <DelayTable reviews={reviews} emptyRow={tab.emptyRow} />}
    </>
  );
}
