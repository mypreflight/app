import type { LinkDiscordAccountResponse } from "~/features/user/request";

export type DiscordHandoff = {
  failure?: string;
  link?: LinkDiscordAccountResponse;
};
