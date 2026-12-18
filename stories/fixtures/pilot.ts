import { fn } from "storybook/test";
import type { AuthContextType } from "~/app-state/useAuth";
import { WeatherSource } from "~/features/airport/model/airport.model";
import { type CollectedPostcard, PostcardStatus } from "~/features/postcard/model/postcard.model";
import { type User, UserRole } from "~/features/user/model/user.model";

export const rickDoe: User = {
  id: "e0370973-b095-4180-8bf0-ab96e224bcd2",
  name: "Rick Doe",
  email: "cabin-crew@example.com",
  role: UserRole.CabinCrew,
  currentFlightId: "",
  pilotLicenseId: "PL-20417",
  simbriefUserId: "123456",
  emails: [{ email: "cabin-crew@example.com", isConfirmed: true, active: true }],
  identities: { google: { linked: false }, discord: { linked: false } },
  defaultWeatherSource: WeatherSource.AviationWeatherGov,
  defaultAtisSource: WeatherSource.SayIntentions,
};

export const rickDoeChangingEmail: User = {
  ...rickDoe,
  emails: [...rickDoe.emails, { email: "rick.doe@example.net", isConfirmed: false, active: false }],
};

export function pilotSession(user: User, refreshUser: () => Promise<void>): AuthContextType {
  return {
    user,
    accessToken: "access-token",
    refreshToken: "refresh-token",
    signIn: fn(async () => user),
    signInWithGoogle: fn(async () => user),
    signInWithDiscord: fn(async () => user),
    signOut: fn(),
    clearSession: fn(),
    refreshUser,
    isLoading: false,
  };
}

type Scene = {
  sky: string;
  horizon: string;
  sun: string;
  skyline: string;
  ground: string;
};

const ART_WIDTH = 1152;
const ART_HEIGHT = 1536;

function postcardArt(city: string, { sky, horizon, sun, skyline, ground }: Scene): string {
  const towers = [
    [80, 980, 140],
    [240, 860, 120],
    [380, 1040, 160],
    [560, 760, 110],
    [690, 920, 150],
    [860, 1000, 130],
    [1000, 880, 100],
  ]
    .map(([x, top, width]) => `<rect x="${x}" y="${top}" width="${width}" height="${1240 - top}" fill="${skyline}"/>`)
    .join("");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${ART_WIDTH} ${ART_HEIGHT}"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky}"/><stop offset="1" stop-color="${horizon}"/></linearGradient></defs><rect width="${ART_WIDTH}" height="${ART_HEIGHT}" fill="url(#sky)"/><circle cx="820" cy="520" r="150" fill="${sun}"/>${towers}<rect y="1240" width="${ART_WIDTH}" height="296" fill="${ground}"/><text x="576" y="1420" text-anchor="middle" font-family="Georgia, serif" font-size="120" fill="#ffffff">${city}</text></svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function collected(
  id: string,
  city: { id: string; name: string },
  country: { code: string; name: string },
  scene: Scene,
  awardedAt: string,
  seenAt: string | null,
): CollectedPostcard {
  return {
    id,
    city,
    country,
    imageUrl: postcardArt(city.name, scene),
    width: ART_WIDTH,
    height: ART_HEIGHT,
    status: PostcardStatus.Ready,
    awardedAt,
    seenAt,
    visits: 0,
    firstLanding: null,
    landings: [],
  };
}

const UNITED_STATES = { code: "US", name: "United States of America" };
const GERMANY = { code: "DE", name: "Germany" };

export const bostonPostcard = collected(
  "3c0f6f2a-8f1e-4a55-9a43-0d2b6f1c7e21",
  { id: "19364a7d-3982-43e5-9630-9ce7c3a44e98", name: "Boston" },
  UNITED_STATES,
  { sky: "#f6c48f", horizon: "#fbe3c4", sun: "#f08a4b", skyline: "#41506b", ground: "#2c3a52" },
  "2026-11-02T14:18:00.000Z",
  "2026-11-02T15:02:00.000Z",
);

export const frankfurtPostcard = collected(
  "7e2b9d41-3a6c-4f08-b5d2-91c4e7a0f615",
  { id: "0b6a3c55-62a4-4e1b-9d1c-4f5e2a7b8c90", name: "Frankfurt" },
  GERMANY,
  { sky: "#9cc3e6", horizon: "#e3eef7", sun: "#ffffff", skyline: "#5b6b7f", ground: "#3d4a5c" },
  "2026-11-12T08:41:00.000Z",
  null,
);

export const newYorkPostcard = collected(
  "c51a07e3-9d2f-4b6e-8a14-6f3e2d1c0b97",
  { id: "6ef8953e-7c45-417a-b850-7e3c53de54cd", name: "New York" },
  UNITED_STATES,
  { sky: "#2e3a6e", horizon: "#c97b84", sun: "#f5d6a1", skyline: "#1c2340", ground: "#141a30" },
  "2026-11-12T17:26:00.000Z",
  null,
);

export const philadelphiaPostcard = collected(
  "5f9e3b2d-1c4a-4e7f-8d6b-a2c9e0f1b384",
  { id: "e30d5e72-29ca-4f01-8e75-fdc55e3b296a", name: "Philadelphia" },
  UNITED_STATES,
  { sky: "#b7d3c8", horizon: "#eef4ef", sun: "#f3c96b", skyline: "#4a5d57", ground: "#33433e" },
  "2026-11-14T19:03:00.000Z",
  null,
);
