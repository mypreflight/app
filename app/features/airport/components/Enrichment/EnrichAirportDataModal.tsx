import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { HiCloudDownload } from "react-icons/hi";
import { useRevalidator } from "react-router";
import { useToast } from "~/app-state/useToast";
import { OsmProposalReview } from "~/features/airport/components/Enrichment/OsmProposalReview";
import { OsmPullPrompt } from "~/features/airport/components/Enrichment/OsmPullPrompt";
import { OsmPushReport } from "~/features/airport/components/Enrichment/OsmPushReport";
import { useOsmPull } from "~/features/airport/hooks/useOsmPull";
import { useOsmSelection } from "~/features/airport/hooks/useOsmSelection";
import type {
  Airport,
  AirportOsmProposal,
  AirportOsmPullState,
  AirportOsmPushResult,
  OsmProposedChange,
} from "~/features/airport/model/airport.model";
import { OsmChangeStatus, OsmPullStatus } from "~/features/airport/model/airport.model";
import {
  describeOsmPullFailure,
  describeOsmPushFailure,
  describeOsmStartFailure,
} from "~/features/airport/model/mapper/osmFailure.mapper";
import { useApi } from "~/shared/api/useApi";
import { ModalActions } from "~/shared/ui/Modal/ModalActions";

type Props = {
  airport: Pick<Airport, "id" | "icaoCode">;
  close: () => void;
  onApplied?: () => void;
};

const NO_CHANGES: OsmProposedChange[] = [];

type Outcome = {
  tone: "success" | "warning";
  message: string;
};

function countRecords(count: number): string {
  return `${count} ${count === 1 ? "record" : "records"}`;
}

function countChanges(count: number): string {
  return `${count} ${count === 1 ? "change" : "changes"}`;
}

const PULL_EXPIRED = "The pull held for this airport has expired. Pull the data again.";

export function EnrichAirportDataModal({ airport, close, onApplied }: Props) {
  const { airportService } = useApi();
  const { error: showError, success, warning } = useToast();
  const revalidator = useRevalidator();

  const [proposal, setProposal] = useState<AirportOsmProposal | null>(null);
  const [pullNumber, setPullNumber] = useState(0);
  const [report, setReport] = useState<AirportOsmPushResult | null>(null);
  const [isChecking, setIsChecking] = useState(true);
  const [isStarting, setIsStarting] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [pullError, setPullError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);

  const showFailure = (message: string) => {
    if (proposal === null) {
      setPullError(message);
    } else {
      showError(message);
    }
  };

  const loadProposal = async () => {
    try {
      setProposal(await airportService.fetchOpenStreetMapProposal(airport.id));
      setPullNumber((current) => current + 1);
      setReport(null);
    } catch (failure) {
      showFailure(describeOsmStartFailure(failure));
    }
  };

  const settle = (state: AirportOsmPullState) => {
    if (state.status === OsmPullStatus.Idle && state.held) {
      loadProposal();
    } else {
      showFailure(describeOsmPullFailure(state, airport.icaoCode));
    }
  };

  const fetchPull = useCallback(() => airportService.fetchOpenStreetMapPull(airport.id), [airportService, airport.id]);
  const osmPull = useOsmPull(fetchPull, settle);
  const pullRun = osmPull.run;
  const isPulling = pullRun !== null || isStarting;

  const openWith = (state: AirportOsmPullState) => {
    if (state.status === OsmPullStatus.Pulling) {
      osmPull.follow(state);
    } else if (state.status === OsmPullStatus.Failed && !state.held) {
      setPullError(describeOsmPullFailure(state, airport.icaoCode));
    }

    if (state.held) {
      loadProposal();
    }
  };

  const latestOpenWith = useRef(openWith);
  latestOpenWith.current = openWith;

  // A read started earlier carries on while the dialog is closed: pick it up, or the pull it left, on opening.
  useEffect(() => {
    let active = true;

    airportService
      .fetchOpenStreetMapPull(airport.id)
      .then((state) => active && latestOpenWith.current(state))
      .catch(() => undefined)
      .finally(() => active && setIsChecking(false));

    return () => {
      active = false;
    };
  }, [airport.id, airportService]);

  const dismiss = () => {
    if (outcome !== null) {
      (outcome.tone === "warning" ? warning : success)(outcome.message);
    }
    close();
  };

  const selection = useOsmSelection(proposal?.changes ?? NO_CHANGES, pullNumber);
  const selectedKeys = [...selection.keys];
  const removalCount = (proposal?.changes ?? NO_CHANGES).filter(
    (change) => change.status === OsmChangeStatus.Removed && selection.keys.has(change.key),
  ).length;

  const pull = async () => {
    setIsStarting(true);
    setPullError(null);

    try {
      osmPull.follow(await airportService.startOpenStreetMapPull(airport.id));
    } catch (failure) {
      showFailure(describeOsmStartFailure(failure));
    } finally {
      setIsStarting(false);
    }
  };

  const apply = async () => {
    setIsPushing(true);

    try {
      const result = await airportService.pushOpenStreetMapProposal(airport.id, selectedKeys);
      const written = result.totals.added + result.totals.updated + result.totals.removed;

      setReport(result);
      revalidator.revalidate();
      onApplied?.();

      setOutcome(
        result.totals.failed > 0
          ? {
              tone: "warning",
              message: `${countRecords(written)} written, ${result.totals.failed} could not be applied.`,
            }
          : { tone: "success", message: `${countRecords(written)} written to ${airport.icaoCode}.` },
      );
    } catch (failure) {
      showError(describeOsmPushFailure(failure));
    } finally {
      setIsPushing(false);
    }
  };

  const body = () => {
    if (report !== null) {
      return <OsmPushReport result={report} changes={proposal?.changes ?? NO_CHANGES} />;
    }

    if (proposal !== null) {
      return <OsmProposalReview proposal={proposal} selection={selection} refresh={pullRun} onRefresh={pull} />;
    }

    return <OsmPullPrompt icaoCode={airport.icaoCode} run={pullRun} error={pullError} />;
  };

  // With no pull held, GET enrich would read OpenStreetMap itself behind an unseen wait, so look first.
  const reviewAgain = async () => {
    setReport(null);

    try {
      const state = await airportService.fetchOpenStreetMapPull(airport.id);
      if (!state.held) {
        setProposal(null);
        setPullError(state.status === OsmPullStatus.Idle ? PULL_EXPIRED : null);
      }
      openWith(state);
    } catch (failure) {
      showError(describeOsmStartFailure(failure));
    }
  };

  const actions = () => {
    if (report !== null) {
      return (
        <ModalActions
          cancel={{ label: "Review again", onClick: reviewAgain }}
          confirm={{ label: "Done", onClick: dismiss }}
        />
      );
    }

    if (proposal !== null) {
      return (
        <ModalActions
          cancel={{ onClick: dismiss }}
          confirm={{
            label: selectedKeys.length === 0 ? "Apply changes" : `Apply ${countChanges(selectedKeys.length)}`,
            onClick: apply,
            disabled: selectedKeys.length === 0 || isPulling,
            tone: removalCount > 0 ? "danger" : "primary",
          }}
          pending={isPushing}
          pendingLabel="Applying…"
          note={
            removalCount > 0
              ? `Deletes ${countRecords(removalCount)} that OpenStreetMap no longer reports.`
              : "Nothing is written until you apply."
          }
        />
      );
    }

    return (
      <ModalActions
        cancel={{ label: "Close", onClick: dismiss }}
        confirm={{
          label: "Pull data from OpenStreetMap",
          onClick: pull,
          icon: HiCloudDownload,
          disabled: isPulling || isChecking,
        }}
      />
    );
  };

  return (
    <Modal size="5xl" className="text-gray-800 dark:text-white" show onClose={dismiss}>
      <ModalHeader>Enrich airport from OpenStreetMap</ModalHeader>
      <ModalBody>{body()}</ModalBody>
      {actions()}
    </Modal>
  );
}
