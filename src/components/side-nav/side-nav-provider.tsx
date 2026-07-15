import { createContext, useContext, useMemo, useState, type PropsWithChildren } from 'react';

interface SideNavContextValue {
  isOpen: boolean;
  open: () => void;
  close: () => void;
  toggle: () => void;
}

const SideNavContext = createContext<SideNavContextValue | null>(null);

export function useSideNav(): SideNavContextValue {
  const value = useContext(SideNavContext);
  if (!value) {
    throw new Error('useSideNav must be used within a <SideNavProvider />');
  }
  return value;
}

export function SideNavProvider({ children }: PropsWithChildren) {
  const [isOpen, setIsOpen] = useState(false);

  const value = useMemo<SideNavContextValue>(
    () => ({
      isOpen,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      toggle: () => setIsOpen((previous) => !previous),
    }),
    [isOpen]
  );

  return <SideNavContext.Provider value={value}>{children}</SideNavContext.Provider>;
}
