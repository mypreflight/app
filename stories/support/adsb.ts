import type { FlightPathElement } from "~/features/flight";

const LIVE_PATH_ENDPOINT = /\/api\/v1\/flight\/[^/]+\/live-path$/;

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") {
    return input;
  }

  return input instanceof URL ? input.href : input.url;
}

export function serveAdsbTrack(track: FlightPathElement[]): () => void {
  const realFetch = window.fetch;

  window.fetch = async (input, init) => {
    if (LIVE_PATH_ENDPOINT.test(requestUrl(input))) {
      return new Response(JSON.stringify(track), { headers: { "Content-Type": "application/json" } });
    }

    return realFetch(input, init);
  };

  return () => {
    window.fetch = realFetch;
  };
}
