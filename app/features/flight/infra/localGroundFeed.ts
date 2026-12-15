import { LOCAL_GROUND_FEED_PATH, LoopbackPermission } from "~/features/flight/model/localGroundFeed.model";

type LoopbackRequestInit = RequestInit & { targetAddressSpace: "loopback" };

export async function readLoopbackPermission(): Promise<LoopbackPermission> {
  try {
    const status = await navigator.permissions.query({ name: "loopback-network" as PermissionName });

    return Object.values(LoopbackPermission).find((state) => state === status.state) ?? LoopbackPermission.Unknown;
  } catch {
    return LoopbackPermission.Unknown;
  }
}

export async function fetchLocalGroundFeed(port: number, signal: AbortSignal): Promise<unknown> {
  const init: LoopbackRequestInit = {
    method: "GET",
    mode: "cors",
    credentials: "omit",
    cache: "no-store",
    targetAddressSpace: "loopback",
    signal,
  };
  const response = await fetch(`http://127.0.0.1:${port}${LOCAL_GROUND_FEED_PATH}`, init);

  if (!response.ok) {
    throw new Error(`The Transponder's live GSX feed answered ${response.status}`);
  }

  return response.json();
}
