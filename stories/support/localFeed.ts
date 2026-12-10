import type { LoopbackPermission } from "~/features/flight/model/localGroundFeed.model";

const LOOPBACK = "http://127.0.0.1:";

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") {
    return input;
  }

  return input instanceof URL ? input.href : input.url;
}

export type ServedLocalFeed = {
  requests: string[];
  restore: () => void;
};

export function serveLocalGroundFeed(body: unknown, permission: LoopbackPermission): ServedLocalFeed {
  const realFetch = window.fetch;
  const requests: string[] = [];

  window.fetch = async (input, init) => {
    const url = requestUrl(input);

    if (url.startsWith(LOOPBACK)) {
      requests.push(url);
      return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
    }

    return realFetch(input, init);
  };

  Object.defineProperty(navigator.permissions, "query", {
    configurable: true,
    value: async () => ({ state: permission }),
  });

  return {
    requests,
    restore: () => {
      window.fetch = realFetch;
      Reflect.deleteProperty(navigator.permissions, "query");
    },
  };
}
