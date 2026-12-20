import React, { createContext, useCallback, useContext, useMemo, useState } from "react";
import { useLocalStorage } from "~/shared/hooks/useLocalStorage";

type SidebarContextType = {
  isPanelShown: boolean;
  isPanelHidden: boolean;
  toggle: () => void;
  expand: () => void;
  setPanelAvailable: (available: boolean) => void;
};

const SidebarContext = createContext<SidebarContextType>({
  isPanelShown: false,
  isPanelHidden: false,
  toggle: () => {},
  expand: () => {},
  setPanelAvailable: () => {},
});

type Props = {
  children: React.ReactNode;
};

export function SidebarProvider({ children }: Props) {
  const [isCollapsed, setIsCollapsed] = useLocalStorage<boolean>("sidebar-collapsed", false);
  const [isPanelAvailable, setPanelAvailable] = useState(false);

  const toggle = useCallback(() => setIsCollapsed((collapsed) => !collapsed), [setIsCollapsed]);
  const expand = useCallback(() => setIsCollapsed(false), [setIsCollapsed]);

  const value = useMemo(
    () => ({
      isPanelShown: isPanelAvailable && !isCollapsed,
      isPanelHidden: isPanelAvailable && isCollapsed,
      toggle,
      expand,
      setPanelAvailable,
    }),
    [isCollapsed, isPanelAvailable, toggle, expand],
  );

  return <SidebarContext.Provider value={value}>{children}</SidebarContext.Provider>;
}

export const useSidebar = () => useContext(SidebarContext);
