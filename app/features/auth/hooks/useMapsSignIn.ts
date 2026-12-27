import { useCallback, useEffect, useRef, useState } from "react";
import {
  describeMapsSignInFailure,
  isIncompleteMapsSignIn,
  toMapsCallbackUrl,
} from "~/features/auth/model/mapper/mapsSignIn.mapper";
import type { MapsSignInRequest, MapsSignInState } from "~/features/auth/model/mapsSignIn.model";
import { useApi } from "~/shared/api/useApi";

export type MapsSignInControl = {
  state: MapsSignInState;
  retry: () => void;
};

/** Asks for a code for the signed-in user and leaves for MyPreflight Maps with it, to the address the API names. */
export function useMapsSignIn(request: MapsSignInRequest | null): MapsSignInControl {
  const { authService } = useApi();
  const [state, setState] = useState<MapsSignInState>(
    request === null ? { status: "incomplete" } : { status: "continuing" },
  );
  const hasStartedRef = useRef<boolean>(false);

  const start = useCallback(() => {
    if (request === null) {
      return;
    }

    setState({ status: "continuing" });
    authService
      .startMapsSignIn(request.codeChallenge)
      .then((signIn) => window.location.replace(toMapsCallbackUrl(signIn, request.state)))
      .catch((reason) =>
        setState(
          isIncompleteMapsSignIn(reason)
            ? { status: "incomplete" }
            : { status: "failed", message: describeMapsSignInFailure(reason) },
        ),
      );
  }, [authService, request]);

  useEffect(() => {
    if (!hasStartedRef.current) {
      hasStartedRef.current = true;
      start();
    }
  }, [start]);

  return { state, retry: start };
}
