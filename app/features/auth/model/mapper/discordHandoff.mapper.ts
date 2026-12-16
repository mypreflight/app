import type { DiscordHandoff } from "~/features/auth/model/discordHandoff.model";

export type DiscordHandoffState = {
  discord: DiscordHandoff;
};

export function withDiscordHandoff(handoff: DiscordHandoff): DiscordHandoffState {
  return { discord: handoff };
}

export function readDiscordHandoff(locationState: unknown): DiscordHandoff | null {
  if (typeof locationState !== "object" || locationState === null) {
    return null;
  }

  const candidate = (locationState as { discord?: unknown }).discord;

  if (typeof candidate !== "object" || candidate === null) {
    return null;
  }

  return candidate as DiscordHandoff;
}
