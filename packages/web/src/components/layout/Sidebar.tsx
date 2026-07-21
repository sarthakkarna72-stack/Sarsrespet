import { NavLink } from 'react-router-dom';
import { cn } from '../../lib/utils';
import { MAIN_MODULES } from '../../lib/constants';

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function Sidebar({ collapsed, onToggle }: SidebarProps) {
  const enabledModules = MAIN_MODULES.filter((m) => m.enabled);

  return (
    <aside className={cn('flex flex-col', collapsed ? 'w-16' : 'w-60')}>
      {/* Logo */}
      <div className="flex h-14 items-center px-4">
        {!collapsed && <span className="text-lg font-bold">FieldOS</span>}
        <button
          onClick={onToggle}
          className={cn('ml-auto', collapsed && 'mx-auto')}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? '→' : '←'}
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 space-y-1 p-2">
        {enabledModules.map((item) => (
          <NavLink
            key={item.id}
            to={item.path}
            end={item.path === '/'}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                collapsed && 'justify-center',
              )
            }
          >
            <span>{item.label.charAt(0)}</span>
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
