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
