import { createCodeVerifier, createStateValue, deriveCodeChallenge } from "~/features/auth/infra/discordPkce";
import type { DiscordFlowIntent, DiscordFlowState } from "~/features/auth/model/discordFlow.model";
import { buildDiscordAuthorizeUrl } from "~/features/auth/model/mapper/discordAuthorization.mapper";
import { getDiscordClientId } from "~/shared/lib/getDiscordClientId";

type DiscordFlowOptions = {
  joinServer?: boolean;
  returnPath?: string | null;
};

export async function startDiscordFlow(
  intent: DiscordFlowIntent,
  { joinServer = false, returnPath = null }: DiscordFlowOptions = {},
): Promise<void> {
  const clientId = getDiscordClientId();

  if (clientId === null) {
    return;
  }

  const state = createStateValue();
  const codeVerifier = createCodeVerifier();
  const codeChallenge = await deriveCodeChallenge(codeVerifier);

  rememberDiscordFlow({ intent, state, codeVerifier, joinServer, returnPath });

  window.location.assign(buildDiscordAuthorizeUrl({ clientId, state, codeChallenge, joinServer }));
}

const storageKey = "ft.discordFlow";

function isFlowState(candidate: Partial<DiscordFlowState>): candidate is DiscordFlowState {
  return (
    (candidate.intent === "signin" || candidate.intent === "link") &&
    typeof candidate.state === "string" &&
    candidate.state.length > 0 &&
    typeof candidate.codeVerifier === "string" &&
    candidate.codeVerifier.length > 0 &&
    typeof candidate.joinServer === "boolean" &&
    (candidate.returnPath === null || typeof candidate.returnPath === "string")
  );
}

let taken: { value: DiscordFlowState | null } | null = null;

export function rememberDiscordFlow(flow: DiscordFlowState): void {
  taken = null;

  try {
    sessionStorage.setItem(storageKey, JSON.stringify(flow));
  } catch {
    return;
  }
}

function readAndClearStoredFlow(): DiscordFlowState | null {
  let stored: string | null = null;

  try {
    stored = sessionStorage.getItem(storageKey);
    sessionStorage.removeItem(storageKey);
  } catch {
    return null;
  }

  if (stored === null) {
    return null;
  }

  try {
    const parsed = JSON.parse(stored) as Partial<DiscordFlowState>;

    return isFlowState(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function takeDiscordFlow(): DiscordFlowState | null {
  if (taken === null) {
    taken = { value: readAndClearStoredFlow() };
  }

  return taken.value;
}
