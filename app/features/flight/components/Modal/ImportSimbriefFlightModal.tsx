import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import React, { useEffect, useMemo, useState } from "react";
import { FaCircleExclamation, FaFileImport, FaTriangleExclamation } from "react-icons/fa6";
import { Link } from "react-router";
import { SimbriefImportChecklist } from "~/features/flight/components/Modal/SimbriefImportChecklist";
import { useSimbriefImportProgress } from "~/features/flight/hooks/useSimbriefImportProgress";
import {
  awaitsSeatAcceptance,
  simbriefImportFailureStage,
} from "~/features/flight/model/calculation/simbriefImportFailure.calculation";
import {
  simbriefImportStepIndex,
  simbriefImportSteps,
} from "~/features/flight/model/calculation/simbriefImportSteps.calculation";
import type { Flight } from "~/features/flight/model/flight.model";
import { describeSimbriefImportFailure } from "~/features/flight/model/mapper/simbriefImportFailure.mapper";
import type { PlanAboveSeats, SimbriefAccount, SimbriefFlight } from "~/features/user";
import { SimbriefPlanTile } from "~/features/user/components/SimbriefPlanTile";
import { SimbriefPlanTileLoader } from "~/features/user/components/SimbriefPlanTileLoader";
import { planAboveSeats } from "~/features/user/model/calculation/simbriefPlan.calculation";
import { simbriefSeatsSetting, simbriefSeatsSettingsPath } from "~/features/user/model/simbriefSettings.model";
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
  "flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-pretty text-sm text-red-700 dark:border-red-900 dark:bg-red-900/40 dark:text-red-300";

const noticeLook =
  "mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2.5 text-pretty text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200";

type FailureAlertProps = {
  children: React.ReactNode;
};

function FailureAlert({ children }: FailureAlertProps) {
  return (
    <p role="alert" className={`mt-4 ${alertLook}`}>
      <FaCircleExclamation aria-hidden className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

function SeatsHeading() {
  return <p className="font-semibold">Too many passengers for this aircraft</p>;
}

type SeatsFactsProps = {
  aboveSeats: PlanAboveSeats | null;
};

function SeatsFacts({ aboveSeats }: SeatsFactsProps) {
  if (aboveSeats === null) {
    return <p>Your flight plan in SimBrief defines more passengers than the real aircraft carries.</p>;
  }

  const { passengers, registration, seats } = aboveSeats;

  return (
    <p>
      Your flight plan in SimBrief defines <strong>{passengers}</strong> passengers, while the real{" "}
      {registration !== null && (
        <>
          <strong>{registration}</strong>{" "}
        </>
      )}
      aircraft carries a maximum of <strong>{seats}</strong> passengers.
    </p>
  );
}

type SeatsNoticeProps = {
  aboveSeats: PlanAboveSeats | null;
};

function SeatsNotice({ aboveSeats }: SeatsNoticeProps) {
  return (
    <div role="status" className={noticeLook}>
      <FaTriangleExclamation aria-hidden className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
      <div className="space-y-1.5">
        <SeatsHeading />
        <SeatsFacts aboveSeats={aboveSeats} />
        <p>Reject it, edit the flight plan in SimBrief to reduce the number of passengers, and import it here again.</p>
        <p>
          Or accept it as it is: the passenger list stops at{" "}
          {aboveSeats === null ? (
            "the aircraft’s seats"
          ) : (
            <>
              <strong>{aboveSeats.seats}</strong> passengers
            </>
          )}
          , while payload, zero fuel weight and fuel stay exactly as planned in SimBrief.
        </p>
      </div>
    </div>
  );
}

type SeatsRefusalProps = {
  aboveSeats: PlanAboveSeats;
};

function SeatsRefusal({ aboveSeats }: SeatsRefusalProps) {
  return (
    <div role="alert" className={alertLook}>
      <FaCircleExclamation aria-hidden className="mt-0.5 shrink-0" />
      <div className="space-y-1.5">
        <SeatsHeading />
        <SeatsFacts aboveSeats={aboveSeats} />
        <p>Go to SimBrief, edit the flight plan to reduce the number of passengers, and import it here again.</p>
        <p>
          You cannot proceed because you turned on{" "}
          <Link to={simbriefSeatsSettingsPath} className="font-semibold underline underline-offset-2">
            {simbriefSeatsSetting.label}
          </Link>
          . You can always turn it off, but such a flight isn’t realistic.
        </p>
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

function titleFor(latest: LatestPlan, cannotImport: boolean): string {
  if (cannotImport) {
    return "Cannot import this flight";
  }

  return latest.status === "ready" ? `Import ${latest.plan.callsign} from SimBrief` : "Import from SimBrief";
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
  const [reportedAboveSeats, setReportedAboveSeats] = useState(false);
  const [pending, setPending] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const plan = latest.status === "ready" ? latest.plan : null;
  const aboveSeats = planAboveSeats(plan);
  const refused = aboveSeats !== null && refusesAboveSeats;
  const accepting = aboveSeats !== null || reportedAboveSeats;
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

  const askToAccept = async () => {
    const account = await userService.verifySimbriefUser(simbriefUserId).catch(() => null);

    reset();

    if (account !== null && planAboveSeats(account.latestFlight) !== null) {
      setLatest({ status: "ready", plan: account.latestFlight });
      return;
    }

    setReportedAboveSeats(true);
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
        await askToAccept();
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
      <ModalHeader>{titleFor(latest, refused || failure !== null)}</ModalHeader>
      <ModalBody>
        {refused && aboveSeats !== null ? (
          <SeatsRefusal aboveSeats={aboveSeats} />
        ) : (
          <>
            {latest.status === "loading" && <SimbriefPlanTileLoader />}
            {latest.status === "ready" && <SimbriefPlanTile plan={latest.plan} />}
            {latest.status === "failed" && (
              <p className="text-pretty text-sm text-gray-600 dark:text-gray-400">
                Your latest plan couldn’t be previewed. You can still import it.
              </p>
            )}

            {accepting && <SeatsNotice aboveSeats={aboveSeats} />}

            {progress.phase !== "idle" && (
              <SimbriefImportChecklist
                steps={steps}
                progress={progress}
                className="mt-4 border-t border-gray-200 pt-3 dark:border-gray-800"
              />
            )}

            {failure !== null && <FailureAlert>{failure}</FailureAlert>}
          </>
        )}
      </ModalBody>
      <ModalActions
        cancel={{ label: cancelLabelFor(accepting, refused), onClick: close }}
        confirm={{
          label: confirmLabelFor(checksIn, accepting && !refused),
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
