import { useEffect, useState } from 'react';
import { Check, CheckCircle2, RotateCcw, Search, XCircle } from 'lucide-react';
import type { ClaimRecord, ClaimStatus, PortalStats } from '../types/portal';

interface ClaimsViewProps {
  onStatsUpdated: (stats: PortalStats) => void;
  onNotify: (message: string) => void;
}

const CLAIM_STATUS_META: Record<
  ClaimStatus,
  { label: string; colorClass: string }
> = {
  pending: { label: 'Pending Review', colorClass: 'text-amber-700' },
  approved: { label: 'Approved', colorClass: 'text-blue-700' },
  returned: { label: 'Returned', colorClass: 'text-emerald-700' },
  rejected: { label: 'Rejected', colorClass: 'text-red-700' },
};

export function ClaimsView({ onStatsUpdated, onNotify }: ClaimsViewProps) {
  const [claims, setClaims] = useState<ClaimRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'all' | ClaimStatus>('all');
  const [search, setSearch] = useState('');
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [reviewerNotes, setReviewerNotes] = useState<Record<string, string>>({});

  const fetchClaims = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (statusFilter !== 'all') params.set('status', statusFilter);
      if (search.trim()) params.set('search', search.trim());

      const response = await fetch(`/api/claims?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to load claim records.');
      }
      const data = (await response.json()) as {
        claims: ClaimRecord[];
        stats: PortalStats;
      };
      setClaims(data.claims);
      onStatsUpdated(data.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load claims.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchClaims();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, search]);

  const handleUpdateClaim = async (claimId: string, nextStatus: ClaimStatus) => {
    setUpdatingId(claimId);
    try {
      const response = await fetch(`/api/claims/${encodeURIComponent(claimId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: nextStatus,
          reviewerNote: reviewerNotes[claimId] || '',
        }),
      });
      const payload = (await response.json()) as {
        claim?: ClaimRecord;
        stats?: PortalStats;
        error?: string;
      };
      if (!response.ok || !payload.claim || !payload.stats) {
        onNotify(payload.error || 'Could not update claim status.');
        return;
      }

      setClaims((prev) =>
        prev.map((c) => (c.id === claimId ? payload.claim! : c))
      );
      onStatsUpdated(payload.stats);
      onNotify(`Claim marked as ${CLAIM_STATUS_META[nextStatus].label}.`);
    } catch {
      onNotify('Network error while updating claim.');
    } finally {
      setUpdatingId(null);
    }
  };

  const tabs: Array<{ id: 'all' | ClaimStatus; label: string }> = [
    { id: 'all', label: 'All Claims' },
    { id: 'pending', label: 'Pending' },
    { id: 'approved', label: 'Approved' },
    { id: 'returned', label: 'Returned' },
    { id: 'rejected', label: 'Rejected' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Claim Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Verify ownership proof, approve verified claimants, and record completed handoffs.
          </p>
        </div>
      </div>

      {/* Controls Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search claimant, item, or reference..."
            className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700 flex items-center justify-between gap-4">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void fetchClaims()}
            className="px-3 py-1.5 text-xs font-medium bg-white border border-red-300 rounded-lg text-red-700 hover:bg-red-50 whitespace-nowrap"
          >
            Retry
          </button>
        </div>
      )}

      {/* Claims Table / List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="divide-y divide-slate-100">
            {[1, 2, 3].map((row) => (
              <div key={row} className="p-5 animate-pulse flex items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="h-4 bg-slate-200 rounded w-1/3" />
                  <div className="h-3 bg-slate-100 rounded w-2/3" />
                </div>
                <div className="h-8 bg-slate-100 rounded w-28" />
              </div>
            ))}
          </div>
        ) : claims.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <p className="text-base font-medium text-slate-900">
              No claim records match this filter
            </p>
            <p className="text-sm text-slate-500">
              Claims submitted from any lost or found item record will appear here for review.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {claims.map((claim) => {
              const statusInfo = CLAIM_STATUS_META[claim.status];
              const isBusy = updatingId === claim.id;

              return (
                <div
                  key={claim.id}
                  className="p-5 hover:bg-slate-50/70 transition-colors grid grid-cols-1 xl:grid-cols-12 gap-5 items-start"
                >
                  {/* Item & Claimant Summary */}
                  <div className="xl:col-span-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono tabular-nums text-slate-500">
                        {claim.itemReferenceCode}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className={`font-semibold ${statusInfo.colorClass}`}>
                        {statusInfo.label}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {claim.createdAt.slice(0, 10)}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      {claim.itemTitle}
                    </h3>
                    <div className="text-xs text-slate-600 space-y-0.5">
                      <p>
                        <span className="text-slate-500">Claimant:</span>{' '}
                        <span className="font-medium text-slate-900">
                          {claim.claimantName}
                        </span>
                      </p>
                      <p className="text-slate-500">
                        {claim.claimantEmail} · {claim.claimantPhone}
                      </p>
                    </div>
                  </div>

                  {/* Proof & Reviewer Note */}
                  <div className="xl:col-span-5 space-y-2.5">
                    <div>
                      <p className="text-xs font-medium text-slate-500 mb-1">
                        Submitted Ownership Proof
                      </p>
                      <p className="text-sm text-slate-700 leading-relaxed">
                        {claim.proofDetails}
                      </p>
                    </div>
                    <div className="pt-1">
                      <label
                        htmlFor={`note-${claim.id}`}
                        className="block text-xs font-medium text-slate-500 mb-1"
                      >
                        Verification Note
                      </label>
                      <input
                        id={`note-${claim.id}`}
                        type="text"
                        value={reviewerNotes[claim.id] ?? claim.reviewerNote}
                        onChange={(e) =>
                          setReviewerNotes((prev) => ({
                            ...prev,
                            [claim.id]: e.target.value,
                          }))
                        }
                        placeholder="Add verification or pickup log note..."
                        className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="xl:col-span-3 flex flex-wrap xl:justify-end gap-2">
                    {claim.status !== 'approved' && claim.status !== 'returned' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleUpdateClaim(claim.id, 'approved')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-blue-700 text-blue-700 hover:bg-blue-700 hover:text-white disabled:opacity-50 transition-colors whitespace-nowrap"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Approve
                      </button>
                    )}

                    {claim.status !== 'returned' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleUpdateClaim(claim.id, 'returned')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-700 text-white hover:bg-emerald-800 disabled:opacity-50 transition-colors whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Returned
                      </button>
                    )}

                    {claim.status !== 'rejected' && claim.status !== 'returned' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleUpdateClaim(claim.id, 'rejected')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 text-red-700 hover:bg-red-50 hover:border-red-300 disabled:opacity-50 transition-colors whitespace-nowrap"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Reject
                      </button>
                    )}

                    {(claim.status === 'rejected' || claim.status === 'returned') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleUpdateClaim(claim.id, 'pending')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 disabled:opacity-50 transition-colors whitespace-nowrap"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reopen
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
