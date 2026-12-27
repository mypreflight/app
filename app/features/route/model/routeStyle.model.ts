/** The route's lines in pixels and shades, the same on the flat map and on the globe. */
export const ROUTE_AHEAD = { width: 3.5, casing: 6.5, opacity: 1 };
export const ROUTE_PASSED = { width: 1.75, opacity: 0.5 };
export const FLOWN_PATH = { width: 4, casing: 7 };
export const LINE_CASING_OPACITY = 0.85;

/** Within an hour of an ETOPS airport: a quiet circle. The rule's limit is what the route crosses, so it is stronger. */
export const ETOPS_REACH = { width: 1.25, opacity: 0.7, dash: [4, 4] };
export const ETOPS_LIMIT = { width: 2.5, casing: 5.5, opacity: 1 };

export const FIX_DOT = { radius: 2.5, stroke: 1.5 };
