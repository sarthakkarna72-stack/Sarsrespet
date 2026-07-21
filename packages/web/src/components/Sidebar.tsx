import { NavLink } from "react-router-dom";
import { cn } from "../lib/utils";
import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  Calendar,
  FileText,
  Receipt,
  Lightbulb,
  Settings,
  ChevronLeft,
  ChevronRight,
  Globe,
  BarChart3,
  Puzzle,
  MessageSquare,
} from "lucide-react";

export interface NavItem {
  to: string;
  label: string;
  icon: React.ElementType;
  enabled: boolean;
}

const navItems: NavItem[] = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, enabled: true },
  { to: "/leads", label: "Leads", icon: Users, enabled: true },
  { to: "/customers", label: "Customers", icon: Building2, enabled: true },
  { to: "/jobs", label: "Jobs", icon: Briefcase, enabled: true },
  { to: "/calendar", label: "Calendar", icon: Calendar, enabled: true },
  { to: "/estimates", label: "Estimates", icon: FileText, enabled: true },
  { to: "/invoices", label: "Invoices", icon: Receipt, enabled: true },
  { to: "/advisor", label: "Advisor", icon: Lightbulb, enabled: true },
  { to: "/settings", label: "Settings", icon: Settings, enabled: true },
];

const futureNavItems: NavItem[] = [
  { to: "/websites", label: "Websites", icon: Globe, enabled: false },
  { to: "/reports", label: "Reports", icon: BarChart3, enabled: false },
  { to: "/integrations", label: "Integrations", icon: Puzzle, enabled: false },
  { to: "/portal", label: "Customer Portal", icon: MessageSquare, enabled: false },
];

export interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  return (
    <>
      {/* Mobile overlay */}
      <div
        className={cn(
          "fixed inset-0 bg-black/50 z-40 md:hidden",
          collapsed ? "hidden" : "block",
        )}
        onClick={onToggle}
        aria-hidden="true"
      />

      {/* Sidebar */}
      <aside
        className={cn(
          "h-full bg-surface-secondary border-r border-border flex flex-col z-50",
          "transition-all duration-200",
          collapsed ? "w-14" : "w-60",
          "fixed md:relative",
          collapsed ? "-translate-x-full md:translate-x-0" : "translate-x-0",
        )}
      >
        {/* Logo area */}
        <div
          className={cn(
            "h-14 flex items-center border-b border-border px-4",
            collapsed ? "justify-center" : "justify-between",
          )}
        >
          {!collapsed && (
            <span className="text-lg font-bold text-text-primary">FieldOS</span>
          )}
          <button
            onClick={onToggle}
            className="text-text-muted hover:text-text-secondary transition-colors"
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="h-5 w-5" />
            ) : (
              <ChevronLeft className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 p-2 overflow-y-auto">
          <div className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                    collapsed && "justify-center px-2",
                    isActive
                      ? "bg-primary-subtle text-primary"
                      : "text-text-secondary hover:bg-surface-hover hover:text-text-primary",
                  )
                }
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            ))}
          </div>

          {/* Separator */}
          <div className="my-2 border-t border-border-muted" />

          {/* Future modules */}
          <div className="space-y-1">
            {futureNavItems.map((item) => (
              <div
                key={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium opacity-40 pointer-events-none",
                  collapsed && "justify-center px-2",
                  "text-text-muted",
                )}
                title={`${item.label} — Coming soon`}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </div>
            ))}
          </div>
        </nav>
      </aside>
    </>
  );
}
