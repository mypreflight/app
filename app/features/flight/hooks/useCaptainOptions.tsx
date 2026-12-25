import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CrewAvatar, EmptyCrewAvatar } from "~/features/flight/components/Crew/CrewAvatar";
import type { Flight, Pilot } from "~/features/flight/model/flight.model";
import { NO_CAPTAIN } from "~/features/flight/model/flightListQuery.model";
import { describePilotLookupFailure, toPilotLookup } from "~/features/user/model/mapper/pilotLookup.mapper";
import { PILOT_EMAIL_LOOKUP_DELAY_MS, PilotLookupKind } from "~/features/user/model/pilotLookup.model";
import { useApi } from "~/shared/api/useApi";
import type { FilterOption } from "~/shared/ui/DataTable/dataTable.model";

type KnownPilot = Pick<Pilot, "id" | "name"> & {
  pilotLicenseId: string | null;
  email?: string;
};

type CaptainOptions = {
  options: FilterOption[];
  emptyMessage: string;
  search: (value: string) => void;
};

const NOT_FOUND_YET = "Type a whole licence ID or email address to find any pilot.";

const NOBODY: FilterOption = {
  value: NO_CAPTAIN,
  label: "No captain",
  lead: <EmptyCrewAvatar size="sm" />,
};

function toOption({ id, name, pilotLicenseId, email }: KnownPilot): FilterOption {
  return {
    value: id,
    label: name,
    detail: pilotLicenseId ?? undefined,
    keywords: email === undefined ? [] : [email],
    lead: <CrewAvatar name={name} size="sm" tone="flight-deck" />,
  };
}

function withPilots(known: KnownPilot[], found: KnownPilot[]): KnownPilot[] {
  const added = found.filter(
    ({ id }, index) => !known.some((pilot) => pilot.id === id) && found.findIndex((pilot) => pilot.id === id) === index,
  );

  return added.length === 0 ? known : [...known, ...added];
}

export function useCaptainOptions(flights: Flight[], chosen: string[]): CaptainOptions {
  const { userService } = useApi();
  const [known, setKnown] = useState<KnownPilot[]>([]);
  const [emptyMessage, setEmptyMessage] = useState(NOT_FOUND_YET);
  const timer = useRef(0);
  const latestSearch = useRef("");
  const asked = useRef(new Set<string>());

  useEffect(() => {
    setKnown((current) =>
      withPilots(
        current,
        flights.flatMap(({ pilot }) => (pilot === null ? [] : [pilot])),
      ),
    );
  }, [flights]);

  useEffect(() => {
    for (const id of chosen) {
      if (id === NO_CAPTAIN || asked.current.has(id) || known.some((pilot) => pilot.id === id)) continue;
      asked.current.add(id);
      userService
        .fetchUserById(id)
        .then((user) => setKnown((current) => withPilots(current, [user])))
        .catch((error: unknown) => console.error("Failed to load a chosen captain", error));
    }
  }, [chosen, known, userService]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const search = useCallback(
    (value: string) => {
      window.clearTimeout(timer.current);
      latestSearch.current = value;
      const lookup = toPilotLookup(value);
      setEmptyMessage(lookup === null ? NOT_FOUND_YET : "Looking for the pilot…");
      if (lookup === null) return;

      const isEmail = lookup.kind === PilotLookupKind.Email;
      const find = () =>
        (isEmail ? userService.fetchUserByEmail(lookup.value) : userService.fetchUserByLicenseId(lookup.value))
          .then((user) => setKnown((current) => [...current.filter(({ id }) => id !== user.id), user]))
          .catch((error: unknown) => {
            if (latestSearch.current === value) setEmptyMessage(describePilotLookupFailure(error, lookup.kind));
          });
      timer.current = window.setTimeout(find, isEmail ? PILOT_EMAIL_LOOKUP_DELAY_MS : 0);
    },
    [userService],
  );

  const options = useMemo(
    () => [NOBODY, ...known.toSorted((a, b) => a.name.localeCompare(b.name)).map(toOption)],
    [known],
  );

  return { options, emptyMessage, search };
}
