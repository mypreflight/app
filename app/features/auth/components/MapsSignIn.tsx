import React, { useMemo } from "react";
import { useLocation } from "react-router";
import { MapsSignInCard } from "~/features/auth/components/MapsSignInCard";
import { useMapsSignIn } from "~/features/auth/hooks/useMapsSignIn";
import { readMapsSignInRequest } from "~/features/auth/model/mapper/mapsSignIn.mapper";

export function MapsSignIn() {
  const { search } = useLocation();
  const request = useMemo(() => readMapsSignInRequest(search), [search]);
  const { state, retry } = useMapsSignIn(request);

  return <MapsSignInCard state={state} onRetry={retry} />;
}
