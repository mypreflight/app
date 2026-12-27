import { Button, Spinner } from "flowbite-react";
import React from "react";
import { FaCircleExclamation, FaCircleInfo } from "react-icons/fa6";
import type { MapsSignInState } from "~/features/auth/model/mapsSignIn.model";
import { Logo } from "~/shared/ui/Layout/Logo";

type Props = {
  state: MapsSignInState;
  onRetry: () => void;
};

function MapsSignInContent({ state, onRetry }: Props) {
  switch (state.status) {
    case "continuing":
      return (
        <p className="flex items-center gap-3 text-pretty text-sm text-gray-600 dark:text-gray-400" aria-busy>
          <Spinner aria-hidden size="sm" className="shrink-0 motion-reduce:animate-none" />
          <span role="status">Taking you back to the map…</span>
        </p>
      );

    case "incomplete":
      return (
        <p className="flex items-start gap-2 rounded-lg bg-gray-50 px-3 py-2.5 text-pretty text-sm text-gray-600 dark:bg-gray-800 dark:text-gray-300">
          <FaCircleInfo aria-hidden className="mt-0.5 shrink-0" />
          <span>This sign-in link is incomplete. Go back to MyPreflight Maps and choose Sign in again.</span>
        </p>
      );

    case "failed":
      return (
        <>
          <p
            role="alert"
            className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-pretty text-sm text-red-700 dark:border-red-900 dark:bg-red-900/40 dark:text-red-300"
          >
            <FaCircleExclamation aria-hidden className="mt-0.5 shrink-0" />
            <span>{state.message}</span>
          </p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button color="indigo" className="min-h-11 font-bold" onClick={onRetry}>
              Try again
            </Button>
          </div>
        </>
      );
  }
}

export function MapsSignInCard(props: Props) {
  return (
    <section className="flex w-full max-w-md flex-col gap-6 rounded-3xl border border-gray-200 bg-white p-6 sm:p-8 dark:border-gray-800 dark:bg-gray-900">
      <Logo layout="panel" />

      <h1 className="text-xl font-bold text-gray-900 dark:text-white">MyPreflight Maps sign-in</h1>

      <MapsSignInContent {...props} />
    </section>
  );
}
