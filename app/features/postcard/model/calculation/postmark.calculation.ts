import type { MyPostcard } from "~/features/postcard/model/postcard.model";
import {
  LANDING_POSTMARK_ANGLES,
  LANDING_POSTMARK_INK,
  LANDING_POSTMARK_JITTER,
  LANDING_POSTMARK_SLOTS,
  type LandingPostmark,
} from "~/features/postcard/model/postmark.model";

function unitHash(key: string, salt: string): number {
  let hash = 0x811c9dc5;

  for (const character of `${salt}:${key}`) {
    hash = Math.imul(hash ^ character.charCodeAt(0), 0x01000193);
  }

  return (hash >>> 0) / 0x1_0000_0000;
}

function between(from: number, to: number, unit: number): number {
  return from + (to - from) * unit;
}

function inkOf(landingsSince: number, key: string): number {
  const faded = Math.max(
    LANDING_POSTMARK_INK.faintest,
    LANDING_POSTMARK_INK.latest - landingsSince * LANDING_POSTMARK_INK.fadePerLanding,
  );

  return faded + between(-LANDING_POSTMARK_INK.wobble, LANDING_POSTMARK_INK.wobble, unitHash(key, "ink"));
}

export function landingPostmarks(postcard: Pick<MyPostcard, "visits" | "landings">): LandingPostmark[] {
  const landings = postcard.landings ?? [];
  const later = landings.slice(1);
  const firstOrdinal = Math.max(postcard.visits, landings.length) - later.length + 1;

  return later.map(({ landedAt, airport, flight }, index) => {
    const slot = LANDING_POSTMARK_SLOTS[(firstOrdinal + index - 2) % LANDING_POSTMARK_SLOTS.length] ?? { x: 0, y: 0 };

    return {
      key: flight.id,
      airport: airport.icaoCode,
      landedAt,
      x: slot.x + between(-LANDING_POSTMARK_JITTER, LANDING_POSTMARK_JITTER, unitHash(flight.id, "x")),
      y: slot.y + between(-LANDING_POSTMARK_JITTER, LANDING_POSTMARK_JITTER, unitHash(flight.id, "y")),
      angle: between(LANDING_POSTMARK_ANGLES.from, LANDING_POSTMARK_ANGLES.to, unitHash(flight.id, "angle")),
      ink: inkOf(later.length - 1 - index, flight.id),
    };
  });
}
