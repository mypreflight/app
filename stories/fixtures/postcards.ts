import {
  type CollectedPostcard,
  type MyPostcardCollection,
  type PostcardLanding,
  PostcardStatus,
} from "~/features/postcard/model/postcard.model";
import { LANDING_POSTMARK_SLOTS } from "~/features/postcard/model/postmark.model";
import capeTownArt from "./postcards/cape-town.jpg";
import copenhagenArt from "./postcards/copenhagen.jpg";

const HOUR = 3_600_000;

type LandingFixture = {
  icaoCode: string;
  airport: string;
  timezone: string;
  flightNumber: string;
  visits: number;
};

type PostcardFixture = {
  id: string;
  city: string;
  countryCode: string;
  country: string;
  art: string;
  hoursAgo: number;
  seen: boolean;
  landing: LandingFixture;
};

function landingsOf(id: string, awardedAt: string, hoursAgo: number, landing: LandingFixture): PostcardLanding[] {
  const airport = {
    id: `airport-${landing.icaoCode}`,
    icaoCode: landing.icaoCode,
    name: landing.airport,
    timezone: landing.timezone,
  };
  const spacing = (hoursAgo * HOUR) / Math.max(landing.visits, 1);
  const shown = Math.min(landing.visits, LANDING_POSTMARK_SLOTS.length + 1);

  return Array.from({ length: shown }, (_, index) => {
    const ordinal = index === 0 ? 1 : landing.visits - shown + index + 1;

    return {
      landedAt: new Date(Date.parse(awardedAt) + (ordinal - 1) * spacing).toISOString(),
      airport,
      flight: {
        id: ordinal === 1 ? `flight-${id}` : `flight-${id}-${ordinal}`,
        flightNumber: landing.flightNumber,
      },
    };
  });
}

function postcard({
  id,
  city,
  countryCode,
  country,
  art,
  hoursAgo,
  seen,
  landing,
}: PostcardFixture): CollectedPostcard {
  const awardedAt = new Date(Date.now() - hoursAgo * HOUR).toISOString();
  const landings = landingsOf(id, awardedAt, hoursAgo, landing);

  return {
    id,
    city: { id: `city-${id}`, name: city },
    country: { code: countryCode, name: country },
    imageUrl: art,
    width: 720,
    height: 960,
    status: PostcardStatus.Ready,
    awardedAt,
    seenAt: seen ? awardedAt : null,
    visits: landing.visits,
    firstLanding: landings[0] ?? null,
    landings,
  };
}

export function copenhagenPostcard(seen: boolean, hoursAgo = 96): CollectedPostcard {
  return postcard({
    id: "postcard-copenhagen",
    city: "Copenhagen",
    countryCode: "DK",
    country: "Denmark",
    art: copenhagenArt,
    hoursAgo,
    seen,
    landing: {
      icaoCode: "EKCH",
      airport: "Copenhagen Kastrup",
      timezone: "Europe/Copenhagen",
      flightNumber: "SK1415",
      visits: 3,
    },
  });
}

export function homeBasePostcard(visits: number): CollectedPostcard {
  return postcard({
    id: "postcard-copenhagen",
    city: "Copenhagen",
    countryCode: "DK",
    country: "Denmark",
    art: copenhagenArt,
    hoursAgo: 4_000,
    seen: true,
    landing: {
      icaoCode: "EKCH",
      airport: "Copenhagen Kastrup",
      timezone: "Europe/Copenhagen",
      flightNumber: "SK1415",
      visits,
    },
  });
}

export function capeTownPostcard(seen: boolean, hoursAgo = 5): CollectedPostcard {
  return postcard({
    id: "postcard-cape-town",
    city: "Cape Town",
    countryCode: "ZA",
    country: "South Africa",
    art: capeTownArt,
    hoursAgo,
    seen,
    landing: {
      icaoCode: "FACT",
      airport: "Cape Town Intl",
      timezone: "Africa/Johannesburg",
      flightNumber: "BA59",
      visits: 1,
    },
  });
}

export function postcardCollection(postcards: CollectedPostcard[], total = 1284): MyPostcardCollection {
  return { postcards, total };
}

type PosterFixture = {
  id: string;
  city: string;
  countryCode: string;
  country: string;
  sky: string;
  sea: string;
  hoursAgo: number;
  landing: LandingFixture;
};

function posterArt(city: string, sky: string, sea: string): string {
  const skyline = [60, 140, 210, 300, 380, 470, 560, 630]
    .map(
      (x, index) => `<rect x="${x}" y="${520 - (index % 3) * 70 - 60}" width="70" height="${(index % 3) * 70 + 60}" />`,
    )
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="960" viewBox="0 0 720 960"><rect width="720" height="960" fill="${sky}"/><circle cx="540" cy="250" r="90" fill="#fff6d8"/><g fill="#e9e2d0">${skyline}</g><rect y="520" width="720" height="440" fill="${sea}"/><text x="60" y="120" font-family="sans-serif" font-size="64" letter-spacing="6" fill="#ffffff">${city.toUpperCase()}</text></svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function poster({ id, city, countryCode, country, sky, sea, hoursAgo, landing }: PosterFixture): CollectedPostcard {
  return postcard({ id, city, countryCode, country, art: posterArt(city, sky, sea), hoursAgo, seen: true, landing });
}

export function albumPostcards(): CollectedPostcard[] {
  return [
    capeTownPostcard(true),
    copenhagenPostcard(true),
    poster({
      id: "postcard-liege",
      city: "Liège",
      countryCode: "BE",
      country: "Belgium",
      sky: "#9cc3e6",
      sea: "#4f7fb0",
      hoursAgo: 240,
      landing: { icaoCode: "EBLG", airport: "Liège", timezone: "Europe/Brussels", flightNumber: "3V4011", visits: 2 },
    }),
    poster({
      id: "postcard-madrid",
      city: "Madrid",
      countryCode: "ES",
      country: "Spain",
      sky: "#f2c38b",
      sea: "#c9895a",
      hoursAgo: 410,
      landing: {
        icaoCode: "LEMD",
        airport: "Madrid Barajas",
        timezone: "Europe/Madrid",
        flightNumber: "IB3171",
        visits: 1,
      },
    }),
    poster({
      id: "postcard-venice",
      city: "Venice",
      countryCode: "IT",
      country: "Italy",
      sky: "#a9d0e8",
      sea: "#3f86a8",
      hoursAgo: 520,
      landing: {
        icaoCode: "LIPZ",
        airport: "Venice Marco Polo",
        timezone: "Europe/Rome",
        flightNumber: "U23901",
        visits: 1,
      },
    }),
    poster({
      id: "postcard-alicante",
      city: "Alicante",
      countryCode: "ES",
      country: "Spain",
      sky: "#b6dcf0",
      sea: "#2f7fb8",
      hoursAgo: 760,
      landing: {
        icaoCode: "LEAL",
        airport: "Alicante-Elche",
        timezone: "Europe/Madrid",
        flightNumber: "FR1922",
        visits: 4,
      },
    }),
    poster({
      id: "postcard-lisbon",
      city: "Lisbon",
      countryCode: "PT",
      country: "Portugal",
      sky: "#f4d4a4",
      sea: "#5c8fbf",
      hoursAgo: 1100,
      landing: {
        icaoCode: "LPPT",
        airport: "Lisbon Humberto Delgado",
        timezone: "Europe/Lisbon",
        flightNumber: "TP1351",
        visits: 1,
      },
    }),
    poster({
      id: "postcard-toronto",
      city: "Toronto",
      countryCode: "CA",
      country: "Canada",
      sky: "#8fb4d8",
      sea: "#36658f",
      hoursAgo: 1500,
      landing: {
        icaoCode: "CYYZ",
        airport: "Toronto Pearson",
        timezone: "America/Toronto",
        flightNumber: "AC847",
        visits: 2,
      },
    }),
    poster({
      id: "postcard-tallinn",
      city: "Tallinn",
      countryCode: "EE",
      country: "Estonia",
      sky: "#b9c6dc",
      sea: "#56708f",
      hoursAgo: 1800,
      landing: { icaoCode: "EETN", airport: "Tallinn", timezone: "Europe/Tallinn", flightNumber: "LO785", visits: 1 },
    }),
    poster({
      id: "postcard-abu-dhabi",
      city: "Abu Dhabi",
      countryCode: "AE",
      country: "United Arab Emirates",
      sky: "#f1d3a1",
      sea: "#3c94a6",
      hoursAgo: 2400,
      landing: { icaoCode: "OMAA", airport: "Zayed Intl", timezone: "Asia/Dubai", flightNumber: "EY12", visits: 1 },
    }),
  ];
}
