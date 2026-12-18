import React, { useEffect, useMemo, useRef, useState } from "react";
import { EnvelopeCeremony } from "~/features/postcard/components/Ceremony/EnvelopeCeremony";
import { PostcardAlbum } from "~/features/postcard/components/Collection/PostcardAlbum";
import { PostcardAlbumLoader } from "~/features/postcard/components/Collection/PostcardAlbumLoader";
import { usePostcards } from "~/features/postcard/hooks/usePostcards";
import type { CollectedPostcard } from "~/features/postcard/model/postcard.model";
import { usePageTitle } from "~/shared/hooks/usePageTitle";
import { prefersReducedMotion } from "~/shared/lib/reducedMotion";
import { ContainerEmptyState } from "~/shared/ui/Layout/ContainerEmptyState";
import { PageHeader } from "~/shared/ui/Shell/PageHeader";

function settle(slot: HTMLElement | null) {
  if (slot === null || prefersReducedMotion()) {
    return;
  }

  slot.animate([{ scale: 1.06 }, { scale: 0.98, offset: 0.5 }, { scale: 1 }], { duration: 380, easing: "ease-out" });
}

export default function MyPostcardsRoute() {
  usePageTitle("Postcards");

  const { collection, failed, total, waiting, acknowledge } = usePostcards();
  const [ceremony, setCeremony] = useState<CollectedPostcard[] | null>(null);
  const offered = useRef(new Set<string>());
  const slotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (collection === null) {
      return;
    }

    const unoffered = waiting.filter(({ id }) => !offered.current.has(id));

    if (unoffered.length === 0) {
      return;
    }

    for (const { id } of waiting) {
      offered.current.add(id);
    }

    setCeremony(unoffered);
  }, [collection, waiting]);

  const held = useMemo(
    () => new Set((ceremony ?? waiting.filter(({ id }) => !offered.current.has(id))).map(({ id }) => id)),
    [ceremony, waiting],
  );

  const landed = () => {
    setCeremony(null);
    settle(slotRef.current);
  };

  return (
    <>
      <PageHeader title="Postcards" />

      {collection === null ? (
        failed ? (
          <ContainerEmptyState>Your postcards could not be loaded. Reload the page to try again.</ContainerEmptyState>
        ) : (
          <PostcardAlbumLoader />
        )
      ) : (
        <PostcardAlbum collection={collection} total={total} held={held} slotRef={slotRef} />
      )}

      {ceremony !== null && (
        <EnvelopeCeremony
          postcards={ceremony}
          collection={collection ?? []}
          total={total}
          landing={slotRef}
          close={landed}
          onPresented={acknowledge}
        />
      )}
    </>
  );
}
