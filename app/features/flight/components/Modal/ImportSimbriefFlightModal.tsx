import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import React, { useEffect, useMemo, useState } from "react";
import { FaCircleExclamation, FaFileImport, FaTriangleExclamation } from "react-icons/fa6";
import { Link } from "react-router";
import { SimbriefImportChecklist } from "~/features/flight/components/Modal/SimbriefImportChecklist";
import { useSimbriefImportProgress } from "~/features/flight/hooks/useSimbriefImportProgress";
import {
  awaitsSeatAcceptance,
  reportedMessage,
  simbriefImportFailureStage,
} from "~/features/flight/model/calculation/simbriefImportFailure.calculation";
import {
  simbriefImportStepIndex,
  simbriefImportSteps,
} from "~/features/flight/model/calculation/simbriefImportSteps.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { describeSimbriefImportFailure } from "~/features/flight/model/mapper/simbriefImportFailure.mapper";
import type { FailureReason } from "~/features/flight/model/simbriefImportFailure.model";
import type { PlanAboveSeats, SimbriefAccount, SimbriefFlight } from "~/features/user";
import { SimbriefPlanTile } from "~/features/user/components/SimbriefPlanTile";
import { SimbriefPlanTileLoader } from "~/features/user/components/SimbriefPlanTileLoader";
import { planAboveSeats } from "~/features/user/model/calculation/simbriefPlan.calculation";
import { simbriefSeatsSettingsPath } from "~/features/user/model/simbriefSettings.model";
import { useApi } from "~/shared/api/useApi";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";

type Props = {
  simbriefUserId: string;
  prefetchedPlan?: Promise<SimbriefAccount> | null;
  checksIn?: boolean;
  imported: (flight: Flight) => Promise<void> | void;
  close: () => void;
};

type LatestPlan = { status: "loading" } | { status: "ready"; plan: SimbriefFlight } | { status: "failed" };

const alertLook =
  "mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-pretty text-sm text-red-700 dark:border-red-900 dark:bg-red-900/40 dark:text-red-300";

const noticeLook =
  "mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-pretty text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200";

function FailureAlert({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className={alertLook}>
      <FaCircleExclamation aria-hidden className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

function SeatsHeading({ aboveSeats }: { aboveSeats: PlanAboveSeats }) {
  return (
    <p className="font-semibold">
      {aboveSeats.passengers} passengers, {aboveSeats.seats} seats
    </p>
  );
}

function aircraftOf(aboveSeats: PlanAboveSeats): string {
  return aboveSeats.registration ?? "the aircraft";
}

function SeatsNotice({ aboveSeats }: { aboveSeats: PlanAboveSeats }) {
  const { seats } = aboveSeats;

  return (
    <div role="status" className={noticeLook}>
      <FaTriangleExclamation aria-hidden className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
      <div className="space-y-1.5">
        <SeatsHeading aboveSeats={aboveSeats} />
        <p>
          This plan carries more passengers than {aircraftOf(aboveSeats)} seats. Accept it, and the passenger list stops
          at {seats} while payload, zero fuel weight and fuel stay as SimBrief planned them.
        </p>
        <p>Or reject it, and plan it again in SimBrief with no more than {seats} passengers.</p>
      </div>
    </div>
  );
}

function ReportedSeatsNotice({ message }: { message: string }) {
  return (
    <div role="status" className={noticeLook}>
      <FaTriangleExclamation aria-hidden className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
      <p>{message}</p>
    </div>
  );
}

function SeatsRefusal({ aboveSeats }: { aboveSeats: PlanAboveSeats }) {
  return (
    <div role="alert" className={alertLook}>
      <FaCircleExclamation aria-hidden className="mt-0.5 shrink-0" />
      <div className="space-y-1.5">
        <SeatsHeading aboveSeats={aboveSeats} />
        <p>
          This plan carries more passengers than {aircraftOf(aboveSeats)} seats, and your settings refuse such plans.
          Plan it again in SimBrief with no more than {aboveSeats.seats} passengers, then import it.
        </p>
        <Link to={simbriefSeatsSettingsPath} className="inline-block font-medium underline underline-offset-2">
          Change this in your account
        </Link>
      </div>
    </div>
  );
}

function confirmLabelFor(checksIn: boolean, accepting: boolean): string {
  if (checksIn) {
    return accepting ? "Accept and check in" : "Import and check in";
  }

  return accepting ? "Accept and import" : "Import";
}

function cancelLabelFor(accepting: boolean, refused: boolean): string {
  return accepting && !refused ? "Reject plan" : "Cancel";
}

export function ImportSimbriefFlightModal({
  simbriefUserId,
  prefetchedPlan = null,
  checksIn = true,
  imported,
  close,
}: Props) {
  const { userService, flightService } = useApi();
  const [latest, setLatest] = useState<LatestPlan>({ status: "loading" });
  const [refusesAboveSeats, setRefusesAboveSeats] = useState(false);
  const [reportedAboveSeats, setReportedAboveSeats] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const plan = latest.status === "ready" ? latest.plan : null;
  const aboveSeats = planAboveSeats(plan);
  const refused = aboveSeats !== null && refusesAboveSeats;
  const accepting = aboveSeats !== null || reportedAboveSeats !== null;
  const steps = useMemo(() => simbriefImportSteps(plan, checksIn), [plan, checksIn]);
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

  useEffect(() => {
    if (!checksIn) {
      return;
    }

    let active = true;

    userService
      .fetchSimbriefSettings()
      .then((settings) => {
        if (active) setRefusesAboveSeats(settings.refusePlansAboveSeatCapacity);
      })
      .catch(() => {
        if (active) setRefusesAboveSeats(false);
      });

    return () => {
      active = false;
    };
  }, [userService, checksIn]);

  const askToAccept = async (reason: unknown) => {
    const account = await userService.verifySimbriefUser(simbriefUserId).catch(() => null);

    reset();

    if (account !== null && planAboveSeats(account.latestFlight) !== null) {
      setLatest({ status: "ready", plan: account.latestFlight });
      return;
    }

    setReportedAboveSeats(reportedMessage(reason as FailureReason));
  };

  const importPlan = async () => {
    setPending(true);
    setFailure(null);
    start();

    try {
      const flight = await flightService.importFlightFromSimbrief(accepting);
      await finish();
      await imported(flight);
    } catch (reason) {
      if (awaitsSeatAcceptance(reason)) {
        await askToAccept(reason);
        setPending(false);
        return;
      }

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
        {latest.status === "ready" ? `Import ${latest.plan.callsign} from SimBrief` : "Import from SimBrief"}
      </ModalHeader>
      <ModalBody>
        {latest.status === "loading" && <SimbriefPlanTileLoader />}
        {latest.status === "ready" && <SimbriefPlanTile plan={latest.plan} />}
        {latest.status === "failed" && (
          <p className="text-pretty text-sm text-gray-600 dark:text-gray-400">
            Your latest plan couldn’t be previewed. You can still import it.
          </p>
        )}

        {aboveSeats !== null && refused && <SeatsRefusal aboveSeats={aboveSeats} />}
        {aboveSeats !== null && !refused && <SeatsNotice aboveSeats={aboveSeats} />}
        {aboveSeats === null && reportedAboveSeats !== null && <ReportedSeatsNotice message={reportedAboveSeats} />}

        {progress.phase === "idle" && checksIn && !refused && (
          <p className="mt-4 text-pretty text-sm text-gray-600 dark:text-gray-400">
            You’ll be checked in with the plan’s estimated times.
          </p>
        )}
        {progress.phase !== "idle" && (
          <SimbriefImportChecklist
            steps={steps}
            progress={progress}
            className="mt-4 border-t border-gray-200 pt-3 dark:border-gray-800"
          />
        )}

        {failure !== null && <FailureAlert>{failure}</FailureAlert>}
      </ModalBody>
      <ModalActions
        cancel={{ label: cancelLabelFor(accepting, refused), onClick: close }}
        confirm={{
          label: confirmLabelFor(checksIn, accepting),
          icon: FaFileImport,
          onClick: importPlan,
          disabled: refused,
        }}
        pending={pending}
        pendingLabel="Importing…"
      />
    </Modal>
  );
}
