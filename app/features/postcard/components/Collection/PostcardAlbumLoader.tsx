import React from "react";

const BLOCK = "rounded bg-indigo-900/10 dark:bg-indigo-200/10";
const PRINTS = ["first", "second", "third", "fourth"];

export function PostcardAlbumLoader() {
  return (
    <div aria-hidden={true} className="@container flex animate-pulse flex-col pt-4 motion-reduce:animate-none md:pt-0">
      <div className="sky-band relative mt-[76px] flex min-h-[360px] flex-col rounded-2xl border border-indigo-300/60 dark:border-indigo-300/20 @max-[760px]:mt-0">
        <div className="flex flex-col px-10 pt-9 pe-[420px] @max-[760px]:px-6 @max-[760px]:pt-6">
          <div className={`h-14 w-72 max-w-full ${BLOCK}`} />
          <div className={`mt-4 h-4 w-48 ${BLOCK}`} />
          <div className={`mt-3 h-4 w-60 ${BLOCK}`} />
        </div>
        <div className="mt-auto border-t border-indigo-900/15 px-10 pb-5 pt-4 dark:border-indigo-200/20 @max-[760px]:mt-10 @max-[760px]:px-6">
          <div className="me-[380px] flex flex-col gap-2.5 @max-[760px]:me-0">
            <div className={`h-8 w-40 ${BLOCK}`} />
            <div className={`h-[22px] w-full ${BLOCK}`} />
          </div>
        </div>
      </div>
      <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-9 @min-[600px]:grid-cols-3 @min-[600px]:gap-x-7 @min-[880px]:grid-cols-4">
        {PRINTS.map((print) => (
          <div key={print} className="flex flex-col gap-3">
            <div className="aspect-[3/4] rounded bg-gray-200 dark:bg-gray-800" />
            <div className="h-4 w-2/3 rounded bg-gray-200 dark:bg-gray-800" />
          </div>
        ))}
      </div>
    </div>
  );
}
