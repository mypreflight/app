export type DiscordFlowIntent = "signin" | "link";

export type DiscordFlowState = {
  intent: DiscordFlowIntent;
  state: string;
  codeVerifier: string;
  joinServer: boolean;
  returnPath: string | null;
};
