import { useEffect, useState } from 'react';
import { Menu, Plus, Search } from 'lucide-react';
import { ClaimsView } from './components/ClaimsView';
import { FeedbackView } from './components/FeedbackView';
import { ItemCard } from './components/ItemCard';
import { ItemDetailModal } from './components/ItemDetailModal';
import { PostItemModal } from './components/PostItemModal';
import { Sidebar, type ActiveSection } from './components/Sidebar';
import type {
  ItemCategory,
  LostFoundItem,
  PortalStats,
} from './types/portal';

const CATEGORIES: Array<'All' | ItemCategory> = [
  'All',
  'Electronics',
  'Bags & Wallets',
  'Keys & IDs',
  'Accessories',
  'Documents',
  'Other',
];

const SECTION_LABELS: Record<ActiveSection, string> = {
  items: 'Browse Items',
  claims: 'Claim Management',
  feedback: 'Feedback & Summaries',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<ActiveSection>('items');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [stats, setStats] = useState<PortalStats | null>(null);
  const [loadingItems, setLoadingItems] = useState(true);
  const [itemsError, setItemsError] = useState<string | null>(null);

  // Browse filters
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'lost' | 'found'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ItemCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'claim_pending' | 'resolved'>('all');
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  // Modals & toast
  const [postModalOpen, setPostModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<LostFoundItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (message: string) => {
    setNotice(message);
    window.setTimeout(() => {
      setNotice((current) => (current === message ? null : current));
    }, 4500);
  };

  const fetchItems = async () => {
    setLoadingItems(true);
    setItemsError(null);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (categoryFilter !== 'All') params.set('category', categoryFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      params.set('sort', sortOrder);

      const response = await fetch(`/api/items?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to load lost & found items.');
      }
      const data = (await response.json()) as {
        items: LostFoundItem[];
        stats: PortalStats;
      };
      setItems(data.items);
      setStats(data.stats);
    } catch (err) {
      setItemsError(
        err instanceof Error ? err.message : 'Unable to connect to portal server.'
      );
    } finally {
      setLoadingItems(false);
    }
  };

  useEffect(() => {
    if (activeSection === 'items') {
      void fetchItems();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSection, search, typeFilter, categoryFilter, statusFilter, sortOrder]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex">
      <Sidebar
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        stats={stats}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Breadcrumb on left, 1 primary CTA on right */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-500 whitespace-nowrap shrink-0">
                ReclaimDesk
              </span>
              <span className="text-slate-300 shrink-0" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-slate-900 truncate">
                {SECTION_LABELS[activeSection]}
              </span>
            </nav>
          </div>

          <button
            type="button"
            onClick={() => setPostModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
          >
            <Plus className="w-4 h-4" />
            <span>Report Item</span>
          </button>
        </header>

        {/* Inline confirmation banner */}
        {notice && (
          <div className="px-4 sm:px-6 lg:px-8 pt-4">
            <div
              role="status"
              className="max-w-7xl mx-auto px-4 py-3 bg-slate-900 text-white text-sm rounded-lg flex items-center justify-between gap-4"
            >
              <span>{notice}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                className="text-xs text-slate-300 hover:text-white whitespace-nowrap shrink-0"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          <div className="max-w-7xl mx-auto">
            {activeSection === 'items' && (
              <div className="space-y-6">
                {/* Page Heading */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                  <div>
                    <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                      Lost & Found Registry
                    </h1>
                    <p className="text-sm text-slate-600 mt-1">
                      Search reported items, inspect uploaded photographs, or submit a verified ownership claim.
                    </p>
                  </div>
                </div>

                {/* 4-Column Portal KPI Strip */}
                <section
                  aria-label="Portal statistics"
                  className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200"
                >
                  <div className="p-5">
                    <p className="text-xs font-medium text-slate-500">Total Reports</p>
                    <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-slate-900">
                      {stats ? stats.totalItems : '—'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                      {stats ? `${stats.foundItems} found · ${stats.lostItems} lost` : 'Loading...'}
                    </p>
                  </div>

                  <div className="p-5">
                    <p className="text-xs font-medium text-slate-500">Pending Claims</p>
                    <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-amber-700">
                      {stats ? stats.pendingClaims : '—'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveSection('claims')}
                      className="mt-1 text-xs font-medium text-blue-700 hover:underline"
                    >
                      Open claim queue
                    </button>
                  </div>

                  <div className="p-5">
                    <p className="text-xs font-medium text-slate-500">Items Returned</p>
                    <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-emerald-700">
                      {stats ? stats.resolvedItems : '—'}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      Verified handoffs completed
                    </p>
                  </div>

                  <div className="p-5">
                    <p className="text-xs font-medium text-slate-500">User Satisfaction</p>
                    <p className="mt-1.5 font-mono tabular-nums text-2xl font-semibold text-slate-900">
                      {stats ? `${stats.averageRating.toFixed(1)} / 5.0` : '—'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setActiveSection('feedback')}
                      className="mt-1 text-xs font-medium text-blue-700 hover:underline"
                    >
                      {stats ? `View ${stats.totalFeedback} reviews` : 'View feedback'}
                    </button>
                  </div>
                </section>

                {/* Search & Filter Toolbar */}
                <section
                  aria-label="Search and filters"
                  className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col xl:flex-row xl:items-center justify-between gap-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 flex-1">
                    <div className="relative flex-1 max-w-md">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search by item name, location, or code..."
                        className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>

                    <div className="inline-flex p-1 bg-slate-100 rounded-lg self-start">
                      {(['all', 'found', 'lost'] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTypeFilter(t)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                            typeFilter === t
                              ? 'bg-white text-slate-900 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {t === 'all' ? 'All Items' : t === 'found' ? 'Found' : 'Lost'}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      aria-label="Filter by category"
                      value={categoryFilter}
                      onChange={(e) =>
                        setCategoryFilter(e.target.value as 'All' | ItemCategory)
                      }
                      className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    >
                      {CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat === 'All' ? 'All Categories' : cat}
                        </option>
                      ))}
                    </select>

                    <select
                      aria-label="Filter by status"
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(
                          e.target.value as
                            | 'all'
                            | 'open'
                            | 'claim_pending'
                            | 'resolved'
                        )
                      }
                      className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    >
                      <option value="all">All Statuses</option>
                      <option value="open">Open</option>
                      <option value="claim_pending">Claim Pending</option>
                      <option value="resolved">Resolved</option>
                    </select>

                    <select
                      aria-label="Sort items"
                      value={sortOrder}
                      onChange={(e) =>
                        setSortOrder(e.target.value as 'newest' | 'oldest')
                      }
                      className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    >
                      <option value="newest">Newest First</option>
                      <option value="oldest">Oldest First</option>
                    </select>
                  </div>
                </section>

                {/* Error State */}
                {itemsError && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center justify-between gap-4">
                    <span>{itemsError}</span>
                    <button
                      type="button"
                      onClick={() => void fetchItems()}
                      className="px-3 py-1.5 text-xs font-medium bg-white border border-red-300 rounded-lg text-red-700 hover:bg-red-50 whitespace-nowrap"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {/* Item Grid */}
                {loadingItems ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {[1, 2, 3].map((idx) => (
                      <div
                        key={idx}
                        className="bg-white border border-slate-200 rounded-xl overflow-hidden animate-pulse"
                      >
                        <div className="aspect-[4/3] bg-slate-200" />
                        <div className="p-5 space-y-3">
                          <div className="h-3 bg-slate-200 rounded w-1/2" />
                          <div className="h-5 bg-slate-200 rounded w-3/4" />
                          <div className="h-3 bg-slate-100 rounded w-full" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : items.length === 0 ? (
                  <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
                    <h2 className="text-base font-semibold text-slate-900">
                      No matching lost or found items
                    </h2>
                    <p className="text-sm text-slate-500 max-w-md mx-auto">
                      Try clearing your search filters, or report a new lost or found item with a photograph so others can locate it.
                    </p>
                    <div className="pt-2 flex items-center justify-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSearch('');
                          setTypeFilter('all');
                          setCategoryFilter('All');
                          setStatusFilter('all');
                        }}
                        className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
                      >
                        Reset Filters
                      </button>
                      <button
                        type="button"
                        onClick={() => setPostModalOpen(true)}
                        className="px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800"
                      >
                        Report First Item
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                    {items.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        onSelect={setSelectedItem}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeSection === 'claims' && (
              <ClaimsView onStatsUpdated={setStats} onNotify={showNotice} />
            )}

            {activeSection === 'feedback' && (
              <FeedbackView onStatsUpdated={setStats} onNotify={showNotice} />
            )}
          </div>
        </main>
      </div>

      {/* Modals */}
      <PostItemModal
        open={postModalOpen}
        onClose={() => setPostModalOpen(false)}
        onCreated={(newItem, updatedStats) => {
          setStats(updatedStats);
          if (activeSection === 'items') {
            setItems((prev) => [newItem, ...prev]);
          } else {
            setActiveSection('items');
          }
          showNotice(
            `Report ${newItem.referenceCode} ("${newItem.title}") has been published.`
          );
        }}
      />

      <ItemDetailModal
        item={selectedItem}
        onClose={() => setSelectedItem(null)}
        onClaimSubmitted={(claim, updatedStats) => {
          setStats(updatedStats);
          setItems((prev) =>
            prev.map((item) =>
              item.id === claim.itemId
                ? {
                    ...item,
                    status: 'claim_pending',
                    claimCount: (item.claimCount || 0) + 1,
                  }
                : item
            )
          );
          showNotice(
            `Ownership claim submitted for ${claim.itemReferenceCode}. Track status in Claim Management.`
          );
        }}
      />
    </div>
  );
}
