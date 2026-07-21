import { useState, createContext, useContext } from "react";
import { Sidebar } from "./Sidebar";
import { TopNav } from "./TopNav";
import { PageContainer } from "./PageContainer";
import { TooltipProvider } from "./ui/Tooltip";

interface ShellContextType {
  collapsed: boolean;
  setCollapsed: (v: boolean) => void;
}

const ShellContext = createContext<ShellContextType>({
  collapsed: false,
  setCollapsed: () => {},
});

export function useShell() {
  return useContext(ShellContext);
}

export interface AppShellProps {
  children: React.ReactNode;
}

/**
 * AppShell — Main application layout.
 *
 * Wraps protected routes with sidebar, topnav, and page container.
 * Uses React context for sidebar collapse state.
 */
export default function AppShell({ children }: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  // On mobile, sidebar starts collapsed (hidden)
  const [mobileOpen, setMobileOpen] = useState(false);

  const sidebarCollapsed = !mobileOpen;

  return (
    <ShellContext.Provider value={{ collapsed: sidebarCollapsed, setCollapsed: () => setMobileOpen(!mobileOpen) }}>
      <TooltipProvider>
        <div className="flex h-screen overflow-hidden bg-background">
          <Sidebar
            collapsed={sidebarCollapsed}
            onToggle={() => setMobileOpen(!mobileOpen)}
          />
          <div className="flex flex-1 flex-col min-w-0">
            <TopNav
              onMenuClick={() => setMobileOpen(!mobileOpen)}
            />
            <PageContainer>{children}</PageContainer>
          </div>
        </div>
      </TooltipProvider>
    </ShellContext.Provider>
  );
}
