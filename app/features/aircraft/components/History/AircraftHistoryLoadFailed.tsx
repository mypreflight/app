import { Button } from "flowbite-react";
import React from "react";
import { LuTriangleAlert } from "react-icons/lu";
import { EmptyState } from "~/shared/ui/Layout/EmptyState";

type Props = {
  title: string;
  onRetry: () => void;
};

export function AircraftHistoryLoadFailed({ title, onRetry }: Props) {
  return (
    <div
      role="alert"
      className="rounded-2xl border border-gray-200 bg-white py-7 dark:border-gray-800 dark:bg-gray-900"
    >
      <EmptyState
        icon={LuTriangleAlert}
        title={title}
        description="Check your connection, then try again."
        action={
          <Button color="light" size="sm" onClick={onRetry}>
            Try again
          </Button>
        }
      />
    </div>
  );
}
