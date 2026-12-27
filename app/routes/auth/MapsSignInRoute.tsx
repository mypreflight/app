import React from "react";
import { MapsSignIn } from "~/features/auth/components/MapsSignIn";
import { AuthGuard } from "~/routes/auth/AuthGuard";
import { usePageTitle } from "~/shared/hooks/usePageTitle";

export default function MapsSignInRoute() {
  usePageTitle("MyPreflight Maps sign-in");

  return (
    <AuthGuard loadingFallback={null}>
      <MapsSignIn />
    </AuthGuard>
  );
}
