import {
  type CollectedPostcard,
  type MyPostcardCollection,
  PostcardStatus,
} from "~/features/postcard/model/postcard.model";
import capeTownArt from "./postcards/cape-town.jpg";
import copenhagenArt from "./postcards/copenhagen.jpg";

const HOUR = 3_600_000;

type PostcardFixture = {
  id: string;
  city: string;
  countryCode: string;
  country: string;
  art: string;
  hoursAgo: number;
  seen: boolean;
};

function postcard({ id, city, countryCode, country, art, hoursAgo, seen }: PostcardFixture): CollectedPostcard {
  const awardedAt = new Date(Date.now() - hoursAgo * HOUR).toISOString();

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

function poster({ id, city, countryCode, country, sky, sea, hoursAgo }: PosterFixture): CollectedPostcard {
  return postcard({ id, city, countryCode, country, art: posterArt(city, sky, sea), hoursAgo, seen: true });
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
    }),
    poster({
      id: "postcard-madrid",
      city: "Madrid",
      countryCode: "ES",
      country: "Spain",
      sky: "#f2c38b",
      sea: "#c9895a",
      hoursAgo: 410,
    }),
    poster({
      id: "postcard-venice",
      city: "Venice",
      countryCode: "IT",
      country: "Italy",
      sky: "#a9d0e8",
      sea: "#3f86a8",
      hoursAgo: 520,
    }),
    poster({
      id: "postcard-alicante",
      city: "Alicante",
      countryCode: "ES",
      country: "Spain",
      sky: "#b6dcf0",
      sea: "#2f7fb8",
      hoursAgo: 760,
    }),
    poster({
      id: "postcard-lisbon",
      city: "Lisbon",
      countryCode: "PT",
      country: "Portugal",
      sky: "#f4d4a4",
      sea: "#5c8fbf",
      hoursAgo: 1100,
    }),
    poster({
      id: "postcard-toronto",
      city: "Toronto",
      countryCode: "CA",
      country: "Canada",
      sky: "#8fb4d8",
      sea: "#36658f",
      hoursAgo: 1500,
    }),
    poster({
      id: "postcard-tallinn",
      city: "Tallinn",
      countryCode: "EE",
      country: "Estonia",
      sky: "#b9c6dc",
      sea: "#56708f",
      hoursAgo: 1800,
    }),
    poster({
      id: "postcard-abu-dhabi",
      city: "Abu Dhabi",
      countryCode: "AE",
      country: "United Arab Emirates",
      sky: "#f1d3a1",
      sea: "#3c94a6",
      hoursAgo: 2400,
    }),
  ];
}
