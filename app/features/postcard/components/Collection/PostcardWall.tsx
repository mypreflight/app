import React, { type CSSProperties } from "react";
import { PostcardImage } from "~/features/postcard/components/PostcardImage";
import { PrintSource } from "~/features/postcard/model/album.model";
import { printTilt } from "~/features/postcard/model/calculation/album.calculation";
import type { CollectedPostcard } from "~/features/postcard/model/postcard.model";
import { FormattedIcaoDate } from "~/shared/ui/Date/FormattedIcaoDate";
import { CountryFlag } from "~/shared/ui/Display/CountryFlag";

type PrintProps = {
  postcard: CollectedPostcard;
  lifted: boolean;
  onOpen: (postcard: CollectedPostcard, print: HTMLElement) => void;
};

function Print({ postcard, lifted, onOpen }: PrintProps) {
  const tilt: CSSProperties = { ["--print-tilt" as string]: `${printTilt(postcard.id)}deg` };

  return (
    <figure className="flex min-w-0 flex-col gap-3">
      <button
        type="button"
        data-print={postcard.id}
        data-source={PrintSource.Wall}
        data-lifted={lifted}
        onClick={(event) => onOpen(postcard, event.currentTarget)}
        aria-label={`See the postcard from ${postcard.city.name} larger`}
        className="postcard-print"
        style={tilt}
      >
        <PostcardImage
          imageUrl={postcard.imageUrl}
          cityName={postcard.city.name}
          width={postcard.width}
          height={postcard.height}
          className="rounded-[2px]"
        />
      </button>

      <figcaption className="flex min-w-0 flex-col gap-1 px-0.5">
        <span className="flex min-w-0 items-baseline justify-between gap-3">
          <span className="truncate text-sm font-semibold text-gray-900 dark:text-white" title={postcard.city.name}>
            {postcard.city.name}
          </span>
          <span className="shrink-0 font-mono text-xs tabular-nums text-gray-600 dark:text-gray-400">
            <FormattedIcaoDate date={new Date(postcard.awardedAt)} />
          </span>
        </span>
        <span className="flex min-w-0 items-center gap-1.5">
          <CountryFlag code={postcard.country.code} name={postcard.country.name} />
          <span className="truncate text-xs text-gray-600 dark:text-gray-400" title={postcard.country.name}>
            {postcard.country.name}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

type Props = {
  postcards: CollectedPostcard[];
  lifted: string | null;
  onOpen: (postcard: CollectedPostcard, print: HTMLElement) => void;
};

export function PostcardWall({ postcards, lifted, onOpen }: Props) {
  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-9 @min-[600px]:grid-cols-3 @min-[600px]:gap-x-7 @min-[880px]:grid-cols-4 @min-[880px]:gap-y-10">
      {postcards.map((postcard) => (
        <Print key={postcard.id} postcard={postcard} lifted={lifted === postcard.id} onOpen={onOpen} />
      ))}
    </div>
  );
}
