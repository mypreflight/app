import React, { type Ref, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { PostcardAlbumHero } from "~/features/postcard/components/Collection/PostcardAlbumHero";
import { PostcardViewer } from "~/features/postcard/components/Collection/PostcardViewer";
import { PostcardWall } from "~/features/postcard/components/Collection/PostcardWall";
import {
  ALBUM_ORDER_PARAM,
  ALBUM_QUERY_PARAM,
  type OpenedPrint,
  PostcardOrder,
  PrintSource,
} from "~/features/postcard/model/album.model";
import {
  browsedTo,
  canBrowse,
  citiesToGo,
  inOrder,
  matchingSearch,
} from "~/features/postcard/model/calculation/album.calculation";
import { collectionNumber } from "~/features/postcard/model/calculation/collection.calculation";
import type { CollectedPostcard } from "~/features/postcard/model/postcard.model";
import { FilterChoice } from "~/shared/ui/Filter/FilterChoice";
import { FilterInput } from "~/shared/ui/Filter/FilterInput";
import { NoFilterMatchesState } from "~/shared/ui/Filter/NoFilterMatchesState";

const ORDERS: [PostcardOrder, string][] = [
  [PostcardOrder.Newest, "Newest first"],
  [PostcardOrder.Country, "By country"],
];

type ToolbarProps = {
  query: string;
  order: PostcardOrder;
  onQuery: (query: string) => void;
  onOrder: (order: PostcardOrder) => void;
};

function Toolbar({ query, order, onQuery, onOrder }: ToolbarProps) {
  return (
    <div className="mb-8 mt-10 flex flex-wrap items-center justify-between gap-3">
      <fieldset className="flex gap-2">
        <legend className="sr-only">Order</legend>
        {ORDERS.map(([value, label]) => (
          <FilterChoice key={value} label={label} isSelected={order === value} onSelect={() => onOrder(value)} />
        ))}
      </fieldset>
      <FilterInput
        className="w-72 @max-[600px]:w-full"
        placeholder="Find a city or country"
        maxLength={80}
        value={query}
        onChange={onQuery}
      />
    </div>
  );
}

type ToGoProps = {
  count: number;
  total: number;
};

function CitiesToGo({ count, total }: ToGoProps) {
  const toGo = citiesToGo(count, total);

  if (toGo === 0) {
    return null;
  }

  return (
    <section className="mt-16 flex flex-col items-center gap-6 pb-6 text-center">
      <div aria-hidden={true} className="relative h-[196px] w-[200px]">
        <div className="postcard-paper postcard-paper--back left-[22px] top-3 -rotate-[9deg]" />
        <div className="postcard-paper postcard-paper--back left-[38px] top-1.5 rotate-3" />
        <div className="postcard-paper postcard-paper--back left-[30px] top-2.5 -rotate-2" />
      </div>
      <div className="flex max-w-sm flex-col gap-1.5">
        <p className="text-lg font-semibold text-gray-900 dark:text-white">
          <span className="font-mono tabular-nums">{toGo.toLocaleString("en-US")}</span>{" "}
          {toGo === 1 ? "city still to send you a postcard." : "cities still to send you a postcard."}
        </p>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Land somewhere new, and its postcard arrives here in an airmail envelope.
        </p>
      </div>
    </section>
  );
}

function orderFrom(value: string | null): PostcardOrder {
  return value === PostcardOrder.Country ? PostcardOrder.Country : PostcardOrder.Newest;
}

type Props = {
  collection: CollectedPostcard[];
  total: number;
  held: ReadonlySet<string>;
  slotRef?: Ref<HTMLDivElement>;
};

export function PostcardAlbum({ collection, total, held, slotRef }: Props) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [opened, setOpened] = useState<OpenedPrint | null>(null);
  const [origin, setOrigin] = useState<HTMLElement | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const firstOpened = useRef<OpenedPrint | null>(null);

  const query = searchParams.get(ALBUM_QUERY_PARAM) ?? "";
  const order = orderFrom(searchParams.get(ALBUM_ORDER_PARAM));
  const displayed = useMemo(() => collection.filter(({ id }) => !held.has(id)), [collection, held]);
  const shown = useMemo(() => inOrder(matchingSearch(displayed, query), order), [displayed, query, order]);
  const openedPostcard = opened === null ? undefined : displayed.find(({ id }) => id === opened.id);
  const latest = displayed[0] ?? null;

  const setParam = (name: string, value: string) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value === "") {
          next.delete(name);
        } else {
          next.set(name, value);
        }
        return next;
      },
      { replace: true, preventScrollReset: true },
    );
  };

  const openFrom = (source: PrintSource) => (postcard: CollectedPostcard, element: HTMLElement) => {
    const print: OpenedPrint = { id: postcard.id, source };
    firstOpened.current = print;
    setOrigin(element);
    setOpened(print);
  };

  const browse = (step: number) => {
    if (openedPostcard === undefined) {
      return;
    }

    const next = browsedTo(shown, openedPostcard, step);

    if (next !== undefined) {
      const first = firstOpened.current;
      setOpened({ id: next.id, source: first !== null && first.id === next.id ? first.source : PrintSource.Wall });
    }
  };

  const landing = (postcard: CollectedPostcard): HTMLElement | null => {
    const source = opened?.source ?? PrintSource.Wall;

    return (
      rootRef.current?.querySelector<HTMLElement>(
        `[data-print="${CSS.escape(postcard.id)}"][data-source="${source}"]`,
      ) ?? null
    );
  };

  return (
    <div ref={rootRef} className="@container flex flex-col pt-4 md:pt-0">
      <PostcardAlbumHero
        latest={latest}
        previous={displayed[1] ?? null}
        count={collection.length}
        total={total}
        lifted={opened?.source === PrintSource.Hero && opened.id === latest?.id}
        slotRef={slotRef}
        onOpen={openFrom(PrintSource.Hero)}
      />

      {displayed.length > 1 && (
        <Toolbar
          query={query}
          order={order}
          onQuery={(value) => setParam(ALBUM_QUERY_PARAM, value)}
          onOrder={(value) => setParam(ALBUM_ORDER_PARAM, value === PostcardOrder.Newest ? "" : value)}
        />
      )}

      {displayed.length > 1 && shown.length === 0 && (
        <NoFilterMatchesState subject="postcards" onClear={() => setParam(ALBUM_QUERY_PARAM, "")} />
      )}

      {shown.length > 0 && (
        <div className={displayed.length > 1 ? undefined : "mt-12"}>
          <PostcardWall
            postcards={shown}
            lifted={opened?.source === PrintSource.Wall ? opened.id : null}
            onOpen={openFrom(PrintSource.Wall)}
          />
        </div>
      )}

      <CitiesToGo count={collection.length} total={total} />

      {openedPostcard !== undefined && (
        <PostcardViewer
          postcard={openedPostcard}
          number={collectionNumber(collection, openedPostcard.id)}
          total={total}
          browsable={canBrowse(shown, openedPostcard)}
          origin={origin}
          landing={landing}
          onBrowse={browse}
          close={() => setOpened(null)}
        />
      )}
    </div>
  );
}
