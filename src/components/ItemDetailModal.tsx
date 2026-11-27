import { useState, type FormEvent } from 'react';
import { Calendar, ImageOff, Mail, MapPin, User, X } from 'lucide-react';
import type { ClaimRecord, LostFoundItem, PortalStats } from '../types/portal';

interface ItemDetailModalProps {
  item: LostFoundItem | null;
  onClose: () => void;
  onClaimSubmitted: (claim: ClaimRecord, stats: PortalStats) => void;
}

export function ItemDetailModal({
  item,
  onClose,
  onClaimSubmitted,
}: ItemDetailModalProps) {
  const [claimantName, setClaimantName] = useState('');
  const [claimantEmail, setClaimantEmail] = useState('');
  const [claimantPhone, setClaimantPhone] = useState('');
  const [proofDetails, setProofDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [imageError, setImageError] = useState(false);

  if (!item) return null;

  const isResolved = item.status === 'resolved';

  const handleClaimSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          itemId: item.id,
          claimantName,
          claimantEmail,
          claimantPhone,
          proofDetails,
        }),
      });

      const payload = (await response.json()) as {
        claim?: ClaimRecord;
        stats?: PortalStats;
        error?: string;
      };

      if (!response.ok || !payload.claim || !payload.stats) {
        setError(payload.error || 'Unable to submit claim. Please review your details.');
        return;
      }

      onClaimSubmitted(payload.claim, payload.stats);
      setClaimantName('');
      setClaimantEmail('');
      setClaimantPhone('');
      setProofDetails('');
      onClose();
    } catch {
      setError('Network error while submitting claim.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="item-detail-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs text-slate-500 min-w-0">
            <span
              className={`font-semibold ${
                item.type === 'found' ? 'text-emerald-700' : 'text-red-700'
              }`}
            >
              {item.type === 'found' ? 'Found Item' : 'Lost Item'}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{item.referenceCode}</span>
            <span aria-hidden="true">·</span>
            <span className="truncate">{item.category}</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close details"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left Column: Photograph & Record Info */}
          <div className="lg:col-span-6 p-6 border-b lg:border-b-0 lg:border-r border-slate-200 space-y-5">
            <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200">
              {item.imageUrl && !imageError ? (
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-slate-500">
                  <ImageOff className="w-7 h-7 text-slate-400" />
                  <span className="text-xs">No photograph attached</span>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <h2
                id="item-detail-title"
                className="text-xl font-semibold text-slate-900 leading-snug"
              >
                {item.title}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {item.description}
              </p>
            </div>

            <dl className="pt-4 border-t border-slate-100 space-y-2.5 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500">Location</dt>
                  <dd className="text-slate-800">{item.location}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500">
                    Date {item.type === 'found' ? 'Found' : 'Lost'}
                  </dt>
                  <dd className="font-mono tabular-nums text-slate-800">
                    {item.dateOccurred}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <User className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500">Reported By</dt>
                  <dd className="text-slate-800">{item.contactName}</dd>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Mail className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                <div>
                  <dt className="text-xs text-slate-500">Contact Email</dt>
                  <dd className="text-slate-800">{item.contactEmail}</dd>
                </div>
              </div>
            </dl>
          </div>

          {/* Right Column: Claim Form */}
          <div className="lg:col-span-6 p-6 flex flex-col justify-between">
            <div>
              <h3 className="text-base font-semibold text-slate-900">
                {item.type === 'found' ? 'Submit Ownership Claim' : 'Report Match / Sighting'}
              </h3>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                {isResolved
                  ? 'This record has been resolved and returned to its verified owner.'
                  : 'Provide specific ownership proof (serial numbers, contents, unique marks) so coordinators can verify your claim.'}
              </p>

              {isResolved ? (
                <div className="mt-6 p-4 bg-emerald-50 border border-emerald-200 rounded-lg text-sm text-emerald-800">
                  Item <span className="font-mono">{item.referenceCode}</span> is marked as{' '}
                  <strong>Resolved</strong>. No further claims are accepted.
                </div>
              ) : (
                <form onSubmit={handleClaimSubmit} className="mt-5 space-y-4">
                  {error && (
                    <div
                      role="alert"
                      className="px-3.5 py-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg"
                    >
                      {error}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="claimant-name"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Full Name
                    </label>
                    <input
                      id="claimant-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={claimantName}
                      onChange={(e) => setClaimantName(e.target.value)}
                      placeholder="Your full name"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="claimant-email"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Email Address
                      </label>
                      <input
                        id="claimant-email"
                        type="email"
                        required
                        maxLength={120}
                        value={claimantEmail}
                        onChange={(e) => setClaimantEmail(e.target.value)}
                        placeholder="you@example.org"
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="claimant-phone"
                        className="block text-xs font-medium text-slate-700 mb-1"
                      >
                        Phone (Optional)
                      </label>
                      <input
                        id="claimant-phone"
                        type="tel"
                        maxLength={40}
                        value={claimantPhone}
                        onChange={(e) => setClaimantPhone(e.target.value)}
                        placeholder="+1 (555) 000-0000"
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="claim-proof"
                      className="block text-xs font-medium text-slate-700 mb-1"
                    >
                      Proof of Ownership / Verification Details
                    </label>
                    <textarea
                      id="claim-proof"
                      required
                      minLength={10}
                      maxLength={1000}
                      rows={4}
                      value={proofDetails}
                      onChange={(e) => setProofDetails(e.target.value)}
                      placeholder="Describe distinct engravings, serial numbers, lockscreen details, or items kept inside."
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                    />
                  </div>

                  <div className="pt-2 flex items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                    >
                      Close
                    </button>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-2 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors whitespace-nowrap"
                    >
                      {submitting ? 'Submitting...' : 'Submit Claim'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
