import { discordCallbackPath } from "~/features/auth/model/discordAuthorization.model";

const authorizeEndpoint = "https://discord.com/oauth2/authorize";

const identifyScope = "identify";

const guildsJoinScope = "guilds.join";

export function discordCallbackUrl(): string {
  return new URL(discordCallbackPath, window.location.origin).toString();
}

function scopeFor(joinServer: boolean): string {
  return joinServer ? `${identifyScope} ${guildsJoinScope}` : identifyScope;
}

type AuthorizeUrlOptions = {
  clientId: string;
  state: string;
  codeChallenge: string;
  joinServer: boolean;
};

export function buildDiscordAuthorizeUrl({ clientId, state, codeChallenge, joinServer }: AuthorizeUrlOptions): string {
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: "code",
    redirect_uri: discordCallbackUrl(),
    scope: scopeFor(joinServer),
    state,
    code_challenge: codeChallenge,
    code_challenge_method: "S256",
  });

  if (joinServer) {
    params.set("prompt", "consent");
  }

  return `${authorizeEndpoint}?${params.toString()}`;
}
