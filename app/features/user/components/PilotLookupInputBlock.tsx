import { FloatingLabel } from "flowbite-react";
import React, { useEffect, useRef, useState } from "react";
import { FaXmark } from "react-icons/fa6";
import { describePilotLookupFailure, toPilotLookup } from "~/features/user/model/mapper/pilotLookup.mapper";
import { PILOT_EMAIL_LOOKUP_DELAY_MS, PilotLookupKind } from "~/features/user/model/pilotLookup.model";
import type { GetUserResponse } from "~/features/user/request";
import { useApi } from "~/shared/api/useApi";
import { InputErrorList } from "~/shared/ui/Form/InputErrorList";

type Props = {
  htmlName: string;
  label: string;
  defaultValue?: string;
  errors?: string[];
  setFieldValue: (field: string, value: string, shouldValidate?: boolean) => void;
};

// Finds the pilot a form names by their license ID or the email address they sign in with, and sets the
// field to the pilot's id. Operations only ever find pilot accounts.
export function PilotLookupInputBlock({
  htmlName,
  label,
  defaultValue,
  errors: parentErrors = [],
  setFieldValue,
}: Props) {
  const { userService } = useApi();
  const [pilot, setPilot] = useState<GetUserResponse | null>(null);
  const [input, setInput] = useState("");
  const [errors, setErrors] = useState<string[]>(parentErrors);
  const resolvedInput = useRef<string | null>(null);

  useEffect(() => {
    if (!defaultValue) {
      return;
    }
    userService.fetchUserById(defaultValue).then((user) => {
      const shown = user.pilotLicenseId || user.email;
      resolvedInput.current = shown;
      setPilot(user);
      setInput(shown);
      setFieldValue(htmlName, user.id);
    });
  }, [defaultValue, userService, htmlName, setFieldValue]);

  useEffect(() => {
    setErrors(parentErrors);
  }, [parentErrors]);

  useEffect(() => {
    const lookup = toPilotLookup(input);

    if (lookup === null || input === resolvedInput.current) {
      return;
    }

    let active = true;
    const find = () =>
      (lookup.kind === PilotLookupKind.Email
        ? userService.fetchUserByEmail(lookup.value)
        : userService.fetchUserByLicenseId(lookup.value)
      )
        .then((user) => {
          if (!active) return;
          resolvedInput.current = input;
          setPilot(user);
          setFieldValue(htmlName, user.id);
        })
        .catch((fetchError: unknown) => {
          if (active) setErrors([describePilotLookupFailure(fetchError, lookup.kind)]);
        });
    const timer = setTimeout(find, lookup.kind === PilotLookupKind.Email ? PILOT_EMAIL_LOOKUP_DELAY_MS : 0);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [input, userService, htmlName, setFieldValue]);

  const onInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    resolvedInput.current = null;
    setInput(event.target.value);
    setPilot(null);
    setErrors([]);
    setFieldValue(htmlName, "");
  };

  const clear = () => {
    resolvedInput.current = null;
    setPilot(null);
    setInput("");
    setFieldValue(htmlName, "");
  };

  return (
    <div>
      <FloatingLabel
        variant="outlined"
        name={`${htmlName}-lookup`}
        label={label}
        autoComplete="off"
        spellCheck={false}
        value={input}
        onChange={onInputChange}
        color={errors.length > 0 ? "error" : undefined}
      />
      <InputErrorList errors={errors} errorFocus={errors.length > 0} />
      {pilot && (
        <div className="mt-2 flex items-center justify-between rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 dark:border-gray-700 dark:bg-gray-800/60">
          <div className="min-w-0">
            <span className="block text-sm font-semibold text-gray-900 dark:text-white">{pilot.name}</span>
            {pilot.pilotLicenseId && (
              <span className="block text-xs text-gray-500 dark:text-gray-400">License: {pilot.pilotLicenseId}</span>
            )}
            <span className="block truncate text-xs text-gray-500 dark:text-gray-400">{pilot.email}</span>
          </div>
          <button
            type="button"
            onClick={clear}
            className="text-gray-500 dark:text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
            aria-label="Clear selected pilot"
          >
            <FaXmark />
          </button>
        </div>
      )}
    </div>
  );
}
