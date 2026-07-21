import {
  Bell,
  Search,
  LogOut,
  User,
  Settings,
  Menu,
} from "lucide-react";
import { Avatar, AvatarFallback } from "./ui/Avatar";
import { Button } from "./ui/Button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./ui/DropdownMenu";
import { useAuth } from "../hooks/useAuth";
import { useNavigate } from "react-router-dom";
import { useMemo } from "react";

export interface TopNavProps {
  breadcrumb?: string;
  onMenuClick?: () => void;
}

export function TopNav({ breadcrumb, onMenuClick }: TopNavProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const initials = useMemo(() => {
    if (!user?.name) return "U";
    return user.name
      .split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }, [user?.name]);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <header className="h-14 border-b border-border bg-surface flex items-center px-4 gap-4">
      {/* Left */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          className="md:hidden"
          onClick={onMenuClick}
          aria-label="Toggle menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        {breadcrumb && (
          <h2 className="text-sm font-medium text-text-primary">{breadcrumb}</h2>
        )}
      </div>

      {/* Center: search */}
      <div className="flex-1 flex justify-center">
        <button
          className="hidden sm:flex items-center gap-2 text-sm text-text-muted bg-surface-secondary border border-border rounded-md px-3 py-1.5 hover:text-text-secondary transition-colors"
          type="button"
        >
          <Search className="h-4 w-4" />
          <span className="text-xs">Search</span>
          <kbd className="ml-4 text-[10px] text-text-muted border border-border rounded px-1 py-0.5">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right */}
      <div className="flex items-center gap-2">
        {/* Notifications */}
        <Button variant="ghost" size="sm" aria-label="Notifications">
          <Bell className="h-5 w-5" />
        </Button>

        {/* User menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="rounded-full">
              <Avatar>
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <div className="flex flex-col">
                <span className="text-text-primary">{user?.name}</span>
                <span className="text-text-muted font-normal">
                  {user?.email}
                </span>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate("/settings")}>
              <Settings className="mr-2 h-4 w-4" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem destructive onClick={handleLogout}>
              <LogOut className="mr-2 h-4 w-4" />
              Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
