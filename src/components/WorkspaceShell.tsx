import React, { useState } from 'react';
import {
  Bell,
  Bot,
  Briefcase,
  Compass,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Settings,
  Sparkles,
  Timer,
  User,
  UserCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { AppRoute } from '../types/careeros';
import { BrandLogo } from './ui/BrandLogo';

interface WorkspaceShellProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ route: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { route: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { route: 'discover', label: '01. Discover', icon: Compass },
  { route: 'roadmap', label: '02. Roadmap', icon: MapIcon },
  { route: 'learn', label: '03. Learn & Upskill', icon: GraduationCap },
  { route: 'projects', label: '04. Build & Showcase', icon: FolderKanban },
  { route: 'opportunities', label: '05. Opportunities', icon: Sparkles },
  { route: 'identity', label: '06. Identity & Resume', icon: UserCheck },
  { route: 'internships', label: '07. Internship Prep', icon: Briefcase },
  { route: 'agent', label: '08. AI Career Agent', icon: Bot },
  { route: 'discipline', label: 'Discipline Center', icon: Timer },
];

export function WorkspaceShell({ activeRoute, onNavigate, children }: WorkspaceShellProps) {
  const { workspace, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const unreadCount = workspace?.notifications.filter((n) => !n.isRead).length || 0;
  const activeLabel =
    NAV_ITEMS.find((i) => i.route === activeRoute)?.label ||
    (activeRoute === 'notifications'
      ? 'Notifications'
      : activeRoute === 'profile'
      ? 'Profile'
      : activeRoute === 'settings'
      ? 'Settings'
      : 'Dashboard');

  const handleSelect = (route: AppRoute) => {
    onNavigate(route);
    setMobileOpen(false);
  };

  return (
    <div className="flex min-h-screen bg-[#0B0C10] text-[#F4F4F6]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col justify-between border-r border-white/8 bg-[#0E1015] p-4">
        <div>
          <div className="px-2 py-2">
            <button onClick={() => handleSelect('landing')} className="cursor-pointer">
              <BrandLogo size={24} />
            </button>
          </div>

          <nav className="mt-6 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeRoute === item.route;
              return (
                <button
                  key={item.route}
                  onClick={() => handleSelect(item.route)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[#181B23] text-white border border-white/10'
                      : 'text-[#9CA3AF] hover:bg-white/5 hover:text-white border border-transparent'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#FF7A33]' : 'text-[#8E95A3]'}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-1 border-t border-white/8 pt-4">
          <button
            onClick={() => handleSelect('profile')}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium cursor-pointer ${
              activeRoute === 'profile' ? 'bg-[#181B23] text-white' : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <User className="h-4 w-4 shrink-0" />
            <span>Profile</span>
          </button>
          <button
            onClick={() => handleSelect('settings')}
            className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium cursor-pointer ${
              activeRoute === 'settings' ? 'bg-[#181B23] text-white' : 'text-[#9CA3AF] hover:text-white'
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" />
            <span>Settings</span>
          </button>
          <button
            onClick={logout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium text-[#9CA3AF] hover:text-[#FF4D6D] cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/70" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-10 flex w-72 flex-col justify-between bg-[#0E1015] p-5 border-r border-white/10">
            <div>
              <div className="flex items-center justify-between">
                <BrandLogo size={24} />
                <button onClick={() => setMobileOpen(false)} className="p-1.5 text-[#9CA3AF]">
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="mt-6 space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = activeRoute === item.route;
                  return (
                    <button
                      key={item.route}
                      onClick={() => handleSelect(item.route)}
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-medium ${
                        active ? 'bg-[#181B23] text-white' : 'text-[#9CA3AF]'
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>
            <div className="space-y-1 border-t border-white/8 pt-4">
              <button onClick={() => handleSelect('profile')} className="flex w-full items-center gap-3 px-3 py-2 text-xs text-[#9CA3AF]">
                <User className="h-4 w-4" /> <span>Profile</span>
              </button>
              <button onClick={() => handleSelect('settings')} className="flex w-full items-center gap-3 px-3 py-2 text-xs text-[#9CA3AF]">
                <Settings className="h-4 w-4" /> <span>Settings</span>
              </button>
              <button onClick={logout} className="flex w-full items-center gap-3 px-3 py-2 text-xs text-[#FF4D6D]">
                <LogOut className="h-4 w-4" /> <span>Sign Out</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-white/8 bg-[#0B0C10]/90 px-6 py-3.5 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="rounded-lg border border-white/10 p-2 text-[#C7CAD3] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-xs text-[#8E95A3] truncate">
              <span>CareerOS</span>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-white truncate">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline font-mono text-xs text-[#FFB703] tabular-nums">
              {workspace?.profile.xpPoints || 0} XP
            </span>
            <button
              onClick={() => handleSelect('notifications')}
              className="relative rounded-lg border border-white/10 bg-[#13151B] p-2 text-[#C7CAD3] hover:text-white cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#FF4D6D] px-1 font-mono text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              onClick={() => handleSelect('profile')}
              className="flex items-center gap-2 rounded-lg border border-white/10 bg-[#13151B] px-3 py-1.5 text-xs font-medium text-white hover:border-white/25 cursor-pointer"
            >
              <span className="max-w-[110px] truncate">{workspace?.profile.fullName || 'Account'}</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1240px] flex-1 px-6 py-7">{children}</main>
      </div>
    </div>
  );
}
