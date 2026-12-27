import type { MapsSignIn } from "~/features/auth/model/auth.model";
import type { MapsSignInRequest } from "~/features/auth/model/mapsSignIn.model";
import { unreachableServiceMessage } from "~/features/auth/model/serviceFailure.model";

const failedMessage = "Couldn’t sign you in to MyPreflight Maps right now. Try again in a moment.";

export function readMapsSignInRequest(search: string): MapsSignInRequest | null {
  const params = new URLSearchParams(search);
  const state = params.get("state");
  const codeChallenge = params.get("code_challenge");

  return state && codeChallenge ? { state, codeChallenge } : null;
}

export function toMapsCallbackUrl({ redirectUri, code }: MapsSignIn, state: string): string {
  const url = new URL(redirectUri);
  url.searchParams.set("code", code);
  url.searchParams.set("state", state);

  return url.toString();
}

/** A 400 means the address was cut or changed on the way, so only starting again helps. */
export function isIncompleteMapsSignIn(reason: unknown): boolean {
  return (reason as { statusCode?: number } | null)?.statusCode === 400;
}

export function describeMapsSignInFailure(reason: unknown): string {
  const statusCode = (reason as { statusCode?: number } | null)?.statusCode;

  return statusCode === undefined ? unreachableServiceMessage : failedMessage;
}
