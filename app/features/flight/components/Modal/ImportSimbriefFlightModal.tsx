import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import React, { useEffect, useMemo, useState } from "react";
import { FaCircleExclamation, FaFileImport } from "react-icons/fa6";
import { SimbriefImportChecklist } from "~/features/flight/components/Modal/SimbriefImportChecklist";
import { useSimbriefImportProgress } from "~/features/flight/hooks/useSimbriefImportProgress";
import { simbriefImportFailureStage } from "~/features/flight/model/calculation/simbriefImportFailure.calculation";
import {
  simbriefImportStepIndex,
  simbriefImportSteps,
} from "~/features/flight/model/calculation/simbriefImportSteps.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { describeSimbriefImportFailure } from "~/features/flight/model/mapper/simbriefImportFailure.mapper";
import type { SimbriefAccount, SimbriefFlight } from "~/features/user";
import { SimbriefPlanTile } from "~/features/user/components/SimbriefPlanTile";
import { SimbriefPlanTileLoader } from "~/features/user/components/SimbriefPlanTileLoader";
import { useApi } from "~/shared/api/useApi";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";
import { ModalTitle } from "~/shared/ui/Modal/ModalTitle";

type Props = {
  simbriefUserId: string;
  prefetchedPlan?: Promise<SimbriefAccount> | null;
  imported: (flight: Flight) => Promise<void> | void;
  close: () => void;
};

type LatestPlan = { status: "loading" } | { status: "ready"; plan: SimbriefFlight } | { status: "failed" };

function FailureAlert({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-pretty text-sm text-red-700 dark:border-red-900 dark:bg-red-900/40 dark:text-red-300"
    >
      <FaCircleExclamation aria-hidden className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function ImportSimbriefFlightModal({ simbriefUserId, prefetchedPlan = null, imported, close }: Props) {
  const { userService, flightService } = useApi();
  const [latest, setLatest] = useState<LatestPlan>({ status: "loading" });
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const plan = latest.status === "ready" ? latest.plan : null;
  const steps = useMemo(() => simbriefImportSteps(plan), [plan]);
  const { progress, start, finish, fail, reset } = useSimbriefImportProgress(steps);

  useEffect(() => {
    let active = true;

    (prefetchedPlan ?? userService.verifySimbriefUser(simbriefUserId))
      .then((account) => {
        if (active) setLatest({ status: "ready", plan: account.latestFlight });
      })
      .catch(() => {
        if (active) setLatest({ status: "failed" });
      });

    return () => {
      active = false;
    };
  }, [userService, simbriefUserId, prefetchedPlan]);

  const importPlan = async () => {
    setPending(true);
    setFailure(null);
    start();

    try {
      const flight = await flightService.importFlightFromSimbrief();
      await finish();
      await imported(flight);
    } catch (reason) {
      const failedAt = simbriefImportStepIndex(steps, simbriefImportFailureStage(reason));

      if (failedAt === null) {
        reset();
      } else {
        fail(failedAt);
      }

      setFailure(describeSimbriefImportFailure(reason));
      setPending(false);
    }
  };

  return (
    <Modal size="md" className="text-gray-800 dark:text-white" show onClose={pending ? undefined : close}>
      <ModalHeader>
        <ModalTitle
          context="SimBrief import"
          action={latest.status === "ready" ? latest.plan.callsign : "Latest plan"}
        />
      </ModalHeader>
      <ModalBody>
        {latest.status === "loading" && <SimbriefPlanTileLoader />}
        {latest.status === "ready" && <SimbriefPlanTile plan={latest.plan} />}
        {latest.status === "failed" && (
          <p className="text-pretty text-sm text-gray-600 dark:text-gray-400">
            Your latest plan couldn’t be previewed. You can still import it.
          </p>
        )}

        {progress.phase === "idle" ? (
          <p className="mt-4 text-pretty text-sm text-gray-600 dark:text-gray-400">
            You’ll be checked in with the plan’s estimated times.
          </p>
        ) : (
          <SimbriefImportChecklist
            steps={steps}
            progress={progress}
            className="mt-4 border-t border-gray-200 pt-3 dark:border-gray-800"
          />
        )}

        {failure !== null && <FailureAlert>{failure}</FailureAlert>}
      </ModalBody>
      <ModalActions
        cancel={{ onClick: close }}
        confirm={{ label: "Import and check in", icon: FaFileImport, onClick: importPlan }}
        pending={pending}
        pendingLabel="Importing…"
      />
    </Modal>
  );
}
