import React, { type Ref, useId, useState } from "react";
import { postcardArtUrl } from "~/features/postcard/model/mapper/artUrl.mapper";
import { postmarkDay, postmarkYear } from "~/features/postcard/model/mapper/postmark.mapper";
import type { CollectedPostcard } from "~/features/postcard/model/postcard.model";

type PostmarkProps = {
  city: string;
  awardedAt: string;
};

function Postmark({ city, awardedAt }: PostmarkProps) {
  const arc = useId();

  return (
    <>
      <g fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
        <circle cx={70} cy={42} r={33} />
        <circle cx={70} cy={42} r={24} strokeWidth={1.2} />
        <path d="M10 30c6-5 12 5 18 0s12-5 18 0" />
        <path d="M10 42c6-5 12 5 18 0s12-5 18 0" />
        <path d="M10 54c6-5 12 5 18 0s12-5 18 0" />
      </g>
      <defs>
        <path id={arc} d="M43 42a27 27 0 0 1 54 0" />
      </defs>
      <text fontFamily="Roboto Mono, monospace" fontSize={8.5} fontWeight={700} fill="currentColor" letterSpacing={1.2}>
        <textPath href={`#${arc}`} startOffset="50%" textAnchor="middle">
          {city.toUpperCase()}
        </textPath>
      </text>
      <text
        x={70}
        y={46}
        fontFamily="Roboto Mono, monospace"
        fontSize={9}
        fontWeight={700}
        fill="currentColor"
        textAnchor="middle"
      >
        {postmarkDay(awardedAt)}
      </text>
      <text x={70} y={57} fontFamily="Roboto Mono, monospace" fontSize={7.5} fill="currentColor" textAnchor="middle">
        {postmarkYear(awardedAt)}
      </text>
    </>
  );
}

type StampProps = {
  imageUrl: string;
};

function Stamp({ imageUrl }: StampProps) {
  const [unreachable, setUnreachable] = useState(false);

  return (
    <div className="postcard-stamp">
      {!unreachable && <img src={postcardArtUrl(imageUrl)} alt="" onError={() => setUnreachable(true)} />}
    </div>
  );
}

type Props = {
  postcard: CollectedPostcard;
  number: number;
  total: number;
  postmarkRef?: Ref<SVGSVGElement>;
};

export function PostcardBack({ postcard, number, total, postmarkRef }: Props) {
  return (
    <div className="postcard-back">
      <div className="postcard-back__sheet">
        <div className="postcard-back__head">
          <div className="postcard-back__address">
            <span className="postcard-back__greeting">Greetings from</span>
            <span className="postcard-back__city">{postcard.city.name}</span>
            <span className="postcard-back__country">{postcard.country.name}</span>
          </div>
          <Stamp imageUrl={postcard.imageUrl} />
        </div>
        <svg
          ref={postmarkRef}
          className="postcard-back__postmark"
          width={112}
          height={84}
          viewBox="0 0 112 84"
          aria-hidden={true}
        >
          <Postmark city={postcard.city.name} awardedAt={postcard.awardedAt} />
        </svg>
        <div className="postcard-back__body">
          <div className="postcard-back__note">
            <p className="postcard-back__message">
              Your first visit to {postcard.city.name}. A new city for your collection.
            </p>
            {postcard.firstLanding && (
              <dl className="postcard-back__facts">
                <div>
                  <dt>First landing</dt>
                  <dd title={postcard.firstLanding.airport.name}>
                    {postcard.firstLanding.airport.icaoCode} · {postcard.firstLanding.flight.flightNumber}
                  </dd>
                </div>
                <div>
                  <dt>Landings</dt>
                  <dd>{postcard.visits.toLocaleString("en-US")}</dd>
                </div>
              </dl>
            )}
          </div>
          <span className="postcard-back__divider" />
          <div className="postcard-back__lines" aria-hidden={true}>
            <span />
            <span />
            <span />
          </div>
        </div>
        <span className="postcard-back__footer">
          MyPreflight · Postcard {number.toLocaleString("en-US")} of {total.toLocaleString("en-US")}
        </span>
      </div>
    </div>
  );
}
