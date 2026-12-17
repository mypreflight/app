import React, { type Ref } from "react";
import { twMerge } from "tailwind-merge";
import { SealPlane } from "~/features/postcard/components/Ceremony/SealPlane";
import { postcardArtUrl } from "~/features/postcard/model/mapper/artUrl.mapper";
import type { CollectedPostcard } from "~/features/postcard/model/postcard.model";

type PaperProps = {
  postcard: CollectedPostcard | null;
  className?: string;
};

function Paper({ postcard, className }: PaperProps) {
  if (postcard === null) {
    return <div className={twMerge("postcard-paper postcard-paper--back", className)} />;
  }

  return (
    <div className={twMerge("postcard-paper postcard-paper--art", className)}>
      <img src={postcardArtUrl(postcard.imageUrl)} alt="" loading="lazy" decoding="async" />
    </div>
  );
}

type EnvelopeProps = {
  label: string;
  hidden: boolean;
  onOpen: () => void;
  envelopeRef: Ref<HTMLButtonElement>;
};

function Envelope({ label, hidden, onOpen, envelopeRef }: EnvelopeProps) {
  return (
    <button
      ref={envelopeRef}
      type="button"
      aria-label={label}
      onClick={onOpen}
      className="postcard-envelope left-0.5 top-[110px] z-[2] h-[116px] w-[174px] -rotate-6 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-indigo-500 data-[hidden=true]:invisible dark:focus-visible:outline-indigo-400"
      data-hidden={hidden}
    >
      <span className="postcard-stripes" />
      <span className="postcard-envelope__paper" />
      <svg viewBox="0 0 174 116" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden={true}>
        <path d="M6 111 L87 75 L168 111" fill="none" stroke="rgb(110 90 60 / 0.3)" strokeWidth={1} />
      </svg>
      <span className="postcard-envelope__flap" />
      <span className="postcard-seal size-[30px]">
        <SealPlane size={13} />
      </span>
    </button>
  );
}

type Props = {
  front: CollectedPostcard | null;
  middle: CollectedPostcard | null;
  envelope: string | null;
  envelopeHidden: boolean;
  onOpen: () => void;
  slotRef: Ref<HTMLDivElement>;
  envelopeRef: Ref<HTMLButtonElement>;
};

export function PostcardStack({ front, middle, envelope, envelopeHidden, onOpen, slotRef, envelopeRef }: Props) {
  return (
    <div className="relative h-[216px] w-[172px] shrink-0">
      <Paper postcard={null} className="postcard-fan--back left-2 top-6 -rotate-[11deg]" />
      <Paper postcard={middle} className="postcard-fan--middle left-4 top-5 -rotate-5" />
      <div ref={slotRef} className="absolute left-[30px] top-4 h-[176px] w-[132px] rotate-4">
        <Paper postcard={front} className="postcard-fan--front inset-0" />
      </div>
      {envelope !== null && (
        <Envelope label={envelope} hidden={envelopeHidden} onOpen={onOpen} envelopeRef={envelopeRef} />
      )}
    </div>
  );
}
