import type { Decorator } from "@storybook/react-vite";
import React, { type ReactNode, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";

type OnPageProps = {
  path: string;
  children: ReactNode;
};

function OnPage({ path, children }: OnPageProps) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [arrived, setArrived] = useState(false);

  if (!arrived && pathname === path) {
    setArrived(true);
  }

  useEffect(() => {
    if (!arrived) {
      navigate(path, { replace: true });
    }
  }, [arrived, navigate, path]);

  return arrived || pathname === path ? children : null;
}

export function onPage(path: string): Decorator {
  return (Story) => (
    <OnPage path={path}>
      <Story />
    </OnPage>
  );
}
