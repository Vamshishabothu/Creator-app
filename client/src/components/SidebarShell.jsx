import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  ChevronRight,
  Home,
  LogOut,
  MessageSquare,
  Send,
  Video,
  Wallet,
  Zap,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function SidebarShell({
  children,
  onNavigateAttempt,
  liveNotification,
  onDismissNotification,
  onJoinNotification,
}) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const initials =
    [user?.firstName?.[0], user?.lastName?.[0]].filter(Boolean).join('').toUpperCase() || 'AK';
  const fullName =
    [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Karina Dang';
  const subLabel = user?.email || user?.phone || 'aanya@example.com';
  const handleSlug = user?.username || 'aanya';

  function handleNav(path) {
    if (onNavigateAttempt) {
      onNavigateAttempt(path);
    } else {
      navigate(path);
    }
    setMobileOpen(false);
  }

  const navSections = [
    {
      title: 'OVERVIEW',
      items: [
        { label: 'Home', path: '/preview', icon: Home },
        { label: 'Bookings', path: '/bookings', icon: Calendar },
        { label: 'Messages', path: '/bookings?tab=messages', icon: MessageSquare, disabled: true },
        { label: 'Analytics', path: '/bookings?tab=analytics', icon: BarChart3, disabled: true },
      ],
    },
    {
      title: 'MAIN',
      items: [
        { label: 'Brands & Work', path: '/bookings?tab=brands', icon: Briefcase, badge: 3, disabled: true },
        { label: 'DM Automation', path: '/bookings?tab=dm', icon: Zap, disabled: true },
        { label: 'Scheduling Posts', path: '/bookings?tab=posts', icon: Send, disabled: true },
      ],
    },
    {
      title: 'MORE',
      items: [
        { label: 'Wallet & Earnings', path: '/bookings?tab=wallet', icon: Wallet, disabled: true },
        { label: 'Learn & Earn', path: '/bookings?tab=learn', icon: BookOpen, disabled: true },
      ],
    },
  ];

  const isBookingsActive = location.pathname.startsWith('/bookings');

  return (
    <div className="flex min-h-screen bg-white text-[#18171D]">
      {/* Fixed 266px Sidebar matching Figma */}
      <aside
        className={`${
          mobileOpen ? 'fixed inset-y-0 left-0 z-40 flex' : 'hidden lg:flex'
        } w-[266px] shrink-0 flex-col justify-between border-r border-[#F0EEEB] bg-[#F5F6F9] px-5 py-6`}
      >
        <div className="space-y-5">
          {/* Brand */}
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <div className="h-5 w-5 rounded-[5px] bg-[#18171D]" />
              <span className="text-[15px] font-semibold tracking-tight text-[#18171D]">
                Creators.app
              </span>
            </div>
            {mobileOpen && (
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="text-[#5F5F69] lg:hidden"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* YOUR WEBSITE */}
          <div>
            <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8A8994]">
              YOUR WEBSITE
            </p>
            <button
              type="button"
              onClick={() => handleNav('/preview')}
              className="mt-2 flex w-full items-center justify-between rounded-[10px] border border-[#E2E0E6] bg-white px-2.5 py-2 text-left transition hover:border-[#C8C5D0]"
            >
              <span className="flex items-center gap-2.5 overflow-hidden">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#18171D] text-[10px] font-semibold text-white">
                  {initials}
                </span>
                <span className="truncate text-[12px] font-medium text-[#18171D]">
                  creators.app/{handleSlug}
                </span>
              </span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-[#8A8994]" />
            </button>
          </div>

          {/* Nav Groups */}
          <nav className="space-y-5">
            {navSections.map((group) => (
              <div key={group.title}>
                <p className="px-2 text-[10px] font-semibold uppercase tracking-[0.08em] text-[#8A8994]">
                  {group.title}
                </p>
                <div className="mt-1.5 space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = item.path === '/bookings' && isBookingsActive;
                    return (
                      <button
                        key={item.label}
                        type="button"
                        onClick={() => (item.disabled ? null : handleNav(item.path))}
                        className={`flex h-[40px] w-full items-center justify-between rounded-[8px] px-2.5 text-[13px] transition ${
                          active
                            ? 'border border-[#E2E0E6] bg-white font-semibold text-[#18171D] shadow-xs'
                            : item.disabled
                              ? 'cursor-default text-[#5F5F69] hover:bg-white/60'
                              : 'text-[#5F5F69] hover:bg-white/80 hover:text-[#18171D]'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon className="h-4 w-4 text-[#5F5F69]" />
                          <span>{item.label}</span>
                        </span>
                        {item.badge && (
                          <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#E14B3B] px-1 text-[10px] font-semibold text-white">
                            {item.badge}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Creator Profile */}
        <div className="mt-6 flex items-center justify-between rounded-[12px] border border-[#E2E0E6] bg-white px-3 py-2.5">
          <div className="flex min-w-0 items-center gap-2.5">
            {user?.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt={fullName}
                className="h-8 w-8 shrink-0 rounded-full object-cover"
              />
            ) : (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#18171D] text-[11px] font-semibold text-white">
                {initials}
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-[12px] font-semibold text-[#18171D]">{fullName}</p>
              <p className="truncate text-[11px] text-[#7A7984]">{subLabel}</p>
            </div>
          </div>
          <button
            type="button"
            title="Sign out"
            onClick={() => {
              logout();
              navigate('/');
            }}
            className="rounded-md p-1.5 text-[#5F5F69] transition hover:bg-[#F5F6F9] hover:text-[#18171D]"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 overflow-x-hidden">
        {/* Mobile header trigger */}
        <div className="flex items-center justify-between border-b border-[#F0EEEB] px-5 py-3 lg:hidden">
          <span className="text-[15px] font-semibold text-[#18171D]">Creators.app</span>
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="rounded-lg border border-[#E2E0E6] px-3 py-1.5 text-[12px] font-medium"
          >
            Menu
          </button>
        </div>

        {children}
      </div>

      {/* C51 / C51b Global Upcoming / Live Call Notification Card (Top-right white card) */}
      {liveNotification && (
        <div className="fixed right-6 top-5 z-50 w-full max-w-[360px] rounded-[16px] border border-[#E2E0E6] bg-white p-4 text-[#18171D] shadow-elevation-md">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F5F6F9] text-[13px] font-semibold text-[#353241]">
                {liveNotification.fanName?.[0] || 'K'}
              </span>
              <div>
                {liveNotification.type === 'live' ? (
                  <p className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#D64B3E]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#D64B3E]" />
                    LIVE NOW
                  </p>
                ) : (
                  <p className="text-[10px] font-semibold uppercase tracking-[0.06em] text-[#5F5F69]">
                    STARTS IN 10 MIN
                  </p>
                )}
                <p className="mt-0.5 text-[13px] font-semibold text-[#18171D]">
                  {liveNotification.type === 'live'
                    ? `${liveNotification.fanName?.split(' ')[0]} is waiting — your call has started`
                    : `Your call with ${liveNotification.fanName?.split(' ')[0]} is coming up`}
                </p>
                <p className="mt-0.5 text-[12px] text-[#5F5F69]">
                  {liveNotification.fanName} · {liveNotification.callType} ·{' '}
                  {liveNotification.durationMin} min
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onDismissNotification}
              className="text-[#8D8C96] hover:text-[#18171D]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="mt-3.5 flex gap-2">
            <button
              type="button"
              onClick={onDismissNotification}
              className="flex-1 rounded-[10px] border border-[#E2E0E6] bg-white py-2 text-[12px] font-semibold text-[#18171D] hover:bg-[#FAFAF8]"
            >
              {liveNotification.type === 'live' ? 'Dismiss' : 'Remind me in 5 min'}
            </button>
            <button
              type="button"
              onClick={onJoinNotification}
              className={`inline-flex flex-1 items-center justify-center gap-1.5 rounded-[10px] py-2 text-[12px] font-semibold text-white ${
                liveNotification.type === 'live'
                  ? 'bg-[#D64B3E] hover:bg-[#C13E32]'
                  : 'bg-[#18171D] hover:bg-[#2B2933]'
              }`}
            >
              <Video className="h-3.5 w-3.5" />
              {liveNotification.type === 'live' ? 'Join now' : 'Open lobby'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
