import { ClipboardCheck, MessageSquareText, PackageSearch, X } from 'lucide-react';
import type { PortalStats } from '../types/portal';

export type ActiveSection = 'items' | 'claims' | 'feedback';

interface SidebarProps {
  activeSection: ActiveSection;
  onSelectSection: (section: ActiveSection) => void;
  stats: PortalStats | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeSection,
  onSelectSection,
  stats,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const navItems: Array<{
    id: ActiveSection;
    label: string;
    icon: typeof PackageSearch;
    count: string;
  }> = [
    {
      id: 'items',
      label: 'Browse Items',
      icon: PackageSearch,
      count: stats ? String(stats.totalItems) : '—',
    },
    {
      id: 'claims',
      label: 'Claim Management',
      icon: ClipboardCheck,
      count: stats ? String(stats.pendingClaims) : '—',
    },
    {
      id: 'feedback',
      label: 'Feedback & Summaries',
      icon: MessageSquareText,
      count: stats ? `${stats.averageRating.toFixed(1)}★` : '—',
    },
  ];

  const handleNav = (id: ActiveSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white border-r border-slate-200 w-64">
      <div>
        <div className="flex items-center justify-between px-6 h-16 border-b border-slate-200">
          <button
            type="button"
            onClick={() => handleNav('items')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
          >
            ReclaimDesk
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation"
            className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="px-3 py-5 space-y-1" aria-label="Portal sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                  isActive
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-500'
                    }`}
                  />
                  <span className="truncate whitespace-nowrap">{item.label}</span>
                </span>
                <span
                  className={`font-mono text-xs tabular-nums shrink-0 ${
                    isActive ? 'text-slate-200' : 'text-slate-500'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-5 border-t border-slate-200 space-y-3">
        <p className="text-xs font-medium text-slate-500">Portal Overview</p>
        <dl className="space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <dt className="text-slate-600">Found Reports</dt>
            <dd className="font-mono tabular-nums font-medium text-slate-900">
              {stats ? stats.foundItems : '—'}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-600">Lost Reports</dt>
            <dd className="font-mono tabular-nums font-medium text-slate-900">
              {stats ? stats.lostItems : '—'}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-600">Items Returned</dt>
            <dd className="font-mono tabular-nums font-medium text-emerald-700">
              {stats ? stats.resolvedItems : '—'}
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-slate-600">Community Reviews</dt>
            <dd className="font-mono tabular-nums font-medium text-slate-900">
              {stats ? stats.totalFeedback : '—'}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
