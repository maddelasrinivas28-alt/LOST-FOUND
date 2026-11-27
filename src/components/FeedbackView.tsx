import { useEffect, useState, type FormEvent } from 'react';
import { Search, Star, ThumbsUp } from 'lucide-react';
import type {
  FeedbackCategory,
  FeedbackEntry,
  FeedbackSummary,
  PortalStats,
} from '../types/portal';

interface FeedbackViewProps {
  onStatsUpdated: (stats: PortalStats) => void;
  onNotify: (message: string) => void;
}

const FEEDBACK_CATEGORIES: FeedbackCategory[] = [
  'Recovery Speed',
  'Ease of Use',
  'Claim Verification',
  'General Experience',
];

function StarDisplay({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const iconSize = size === 'md' ? 'w-4 h-4' : 'w-3.5 h-3.5';
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${rating} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${iconSize} ${
            star <= Math.round(rating)
              ? 'fill-amber-500 text-amber-500'
              : 'text-slate-300'
          }`}
        />
      ))}
    </span>
  );
}

export function FeedbackView({ onStatsUpdated, onNotify }: FeedbackViewProps) {
  const [entries, setEntries] = useState<FeedbackEntry[]>([]);
  const [summary, setSummary] = useState<FeedbackSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters
  const [ratingFilter, setRatingFilter] = useState<number>(0);
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [search, setSearch] = useState('');

  // Form state
  const [authorName, setAuthorName] = useState('');
  const [authorRole, setAuthorRole] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [hoveredStar, setHoveredStar] = useState<number>(0);
  const [category, setCategory] = useState<FeedbackCategory>('Recovery Speed');
  const [itemReference, setItemReference] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [upvotingId, setUpvotingId] = useState<string | null>(null);

  const fetchFeedback = async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (ratingFilter > 0) params.set('rating', String(ratingFilter));
      if (categoryFilter !== 'All') params.set('category', categoryFilter);
      if (search.trim()) params.set('search', search.trim());

      const response = await fetch(`/api/feedback?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to load feedback summaries.');
      }
      const data = (await response.json()) as {
        entries: FeedbackEntry[];
        summary: FeedbackSummary;
        stats: PortalStats;
      };
      setEntries(data.entries);
      setSummary(data.summary);
      onStatsUpdated(data.stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load feedback.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchFeedback();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ratingFilter, categoryFilter, search]);

  const handleSubmitFeedback = async (event: FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName,
          authorRole,
          rating,
          category,
          itemReference,
          comment,
        }),
      });

      const payload = (await response.json()) as {
        entry?: FeedbackEntry;
        summary?: FeedbackSummary;
        stats?: PortalStats;
        error?: string;
      };

      if (!response.ok || !payload.entry || !payload.summary || !payload.stats) {
        setFormError(payload.error || 'Please check your feedback entry.');
        return;
      }

      setSummary(payload.summary);
      onStatsUpdated(payload.stats);
      setAuthorName('');
      setAuthorRole('');
      setRating(5);
      setItemReference('');
      setComment('');
      onNotify('Thank you — your feedback and rating have been recorded.');
      void fetchFeedback();
    } catch {
      setFormError('Network error while submitting feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHelpful = async (entryId: string) => {
    setUpvotingId(entryId);
    try {
      const response = await fetch(
        `/api/feedback/${encodeURIComponent(entryId)}/helpful`,
        { method: 'POST' }
      );
      if (!response.ok) return;
      const payload = (await response.json()) as {
        entry: FeedbackEntry;
        summary: FeedbackSummary;
      };
      setEntries((prev) =>
        prev.map((item) => (item.id === entryId ? payload.entry : item))
      );
      setSummary(payload.summary);
    } finally {
      setUpvotingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          User Feedback & Rating Summaries
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Collect community ratings and comments, monitor service sentiment, and review recovery feedback.
        </p>
      </div>

      {/* Feedback Summary Metrics Band */}
      <section
        aria-label="Feedback summary metrics"
        className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-12 gap-6"
      >
        {/* Overall Score */}
        <div className="lg:col-span-3 lg:border-r lg:border-slate-200 lg:pr-6 flex flex-col justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Overall Rating</p>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono tabular-nums text-4xl font-semibold text-slate-900">
                {summary ? summary.averageRating.toFixed(1) : '—'}
              </span>
              <span className="font-mono tabular-nums text-sm text-slate-500">
                / 5.0
              </span>
            </div>
            <div className="mt-2">
              <StarDisplay rating={summary?.averageRating ?? 0} size="md" />
            </div>
          </div>

          <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-500">Total Reviews</p>
              <p className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                {summary ? summary.totalFeedback : '—'}
              </p>
            </div>
            <div>
              <p className="text-slate-500">Positive (4–5★)</p>
              <p className="font-mono tabular-nums text-base font-semibold text-emerald-700 mt-0.5">
                {summary ? `${summary.positivePercentage}%` : '—'}
              </p>
            </div>
          </div>
        </div>

        {/* Star Distribution */}
        <div className="lg:col-span-5 lg:border-r lg:border-slate-200 lg:pr-6 space-y-2.5">
          <p className="text-xs font-medium text-slate-500 mb-3">
            Rating Distribution
          </p>
          {(summary?.distribution ?? [5, 4, 3, 2, 1].map((star) => ({ star, count: 0, percentage: 0 }))).map(
            (bucket) => (
              <button
                key={bucket.star}
                type="button"
                onClick={() =>
                  setRatingFilter((current) =>
                    current === bucket.star ? 0 : bucket.star
                  )
                }
                className={`w-full flex items-center gap-3 text-xs rounded-md px-1.5 py-1 transition-colors ${
                  ratingFilter === bucket.star
                    ? 'bg-slate-100 font-semibold text-slate-900'
                    : 'hover:bg-slate-50 text-slate-600'
                }`}
              >
                <span className="font-mono tabular-nums w-8 text-left shrink-0">
                  {bucket.star}★
                </span>
                <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-800 rounded-full transition-all duration-200"
                    style={{ width: `${bucket.percentage}%` }}
                  />
                </div>
                <span className="font-mono tabular-nums w-16 text-right shrink-0 text-slate-500">
                  {bucket.count} ({bucket.percentage}%)
                </span>
              </button>
            )
          )}
        </div>

        {/* Category Breakdown */}
        <div className="lg:col-span-4 space-y-2.5">
          <p className="text-xs font-medium text-slate-500 mb-3">
            Summary by Category
          </p>
          <div className="divide-y divide-slate-100">
            {(summary?.byCategory ?? []).map((item) => (
              <div
                key={item.category}
                className="py-2 first:pt-0 last:pb-0 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="font-medium text-slate-800 truncate">
                    {item.category}
                  </p>
                  <p className="font-mono tabular-nums text-slate-500">
                    {item.count} {item.count === 1 ? 'review' : 'reviews'}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <StarDisplay rating={item.averageRating} />
                  <span className="font-mono tabular-nums font-semibold text-slate-900 w-7 text-right">
                    {item.count > 0 ? item.averageRating.toFixed(1) : '—'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Split: Submit Feedback + Comments Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Submit Feedback Form */}
        <section className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-6">
          <h2 className="text-base font-semibold text-slate-900">
            Submit Your Feedback
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            Rate your lost-and-found recovery experience and share suggestions.
          </p>

          <form onSubmit={handleSubmitFeedback} className="mt-5 space-y-4">
            {formError && (
              <div
                role="alert"
                className="px-3.5 py-2.5 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg"
              >
                {formError}
              </div>
            )}

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-2">
                Star Rating
              </span>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= (hoveredStar || rating);
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoveredStar(star)}
                      onMouseLeave={() => setHoveredStar(0)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      className="p-1.5 rounded-md hover:bg-slate-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                    >
                      <Star
                        className={`w-6 h-6 transition-colors ${
                          active
                            ? 'fill-amber-500 text-amber-500'
                            : 'text-slate-300'
                        }`}
                      />
                    </button>
                  );
                })}
                <span className="ml-2 font-mono tabular-nums text-xs text-slate-600">
                  {rating}.0 / 5.0
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="fb-name"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Your Name
                </label>
                <input
                  id="fb-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="Full name"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>

              <div>
                <label
                  htmlFor="fb-role"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Role (Optional)
                </label>
                <input
                  id="fb-role"
                  type="text"
                  maxLength={60}
                  value={authorRole}
                  onChange={(e) => setAuthorRole(e.target.value)}
                  placeholder="e.g. Visitor, Staff, Student"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="fb-category"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Feedback Category
                </label>
                <select
                  id="fb-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as FeedbackCategory)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                >
                  {FEEDBACK_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="fb-ref"
                  className="block text-xs font-medium text-slate-700 mb-1"
                >
                  Item Reference (Optional)
                </label>
                <input
                  id="fb-ref"
                  type="text"
                  maxLength={20}
                  value={itemReference}
                  onChange={(e) => setItemReference(e.target.value)}
                  placeholder="e.g. LF-2041"
                  className="w-full px-3 py-2 text-sm font-mono uppercase border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="fb-comment"
                className="block text-xs font-medium text-slate-700 mb-1"
              >
                Comments
              </label>
              <textarea
                id="fb-comment"
                required
                minLength={8}
                maxLength={800}
                rows={4}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share what worked well or how the lost-and-found claim process can be improved."
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full px-4 py-2.5 text-sm font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 disabled:opacity-60 transition-colors"
            >
              {submitting ? 'Submitting Feedback...' : 'Submit Feedback & Rating'}
            </button>
          </form>
        </section>

        {/* Comments List */}
        <section className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <select
                aria-label="Filter by category"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="All">All Categories</option>
                {FEEDBACK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by rating"
                value={ratingFilter}
                onChange={(e) => setRatingFilter(Number(e.target.value))}
                className="px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value={0}>All Ratings</option>
                {[5, 4, 3, 2, 1].map((star) => (
                  <option key={star} value={star}>
                    {star} Stars
                  </option>
                ))}
              </select>
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search comments..."
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
          </div>

          {error && (
            <div className="p-4 bg-red-50 text-xs text-red-700 border-b border-red-200">
              {error}
            </div>
          )}

          {loading ? (
            <div className="divide-y divide-slate-100">
              {[1, 2, 3].map((row) => (
                <div key={row} className="p-5 animate-pulse space-y-2">
                  <div className="h-3.5 bg-slate-200 rounded w-1/3" />
                  <div className="h-3 bg-slate-100 rounded w-full" />
                  <div className="h-3 bg-slate-100 rounded w-2/3" />
                </div>
              ))}
            </div>
          ) : entries.length === 0 ? (
            <div className="p-10 text-center space-y-1.5">
              <p className="text-sm font-medium text-slate-900">
                No feedback entries match these filters
              </p>
              <p className="text-xs text-slate-500">
                Adjust your rating or category filter, or submit a new review on the left.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {entries.map((entry) => (
                <article key={entry.id} className="p-5 space-y-2.5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-1">
                        <span className="text-sm font-semibold text-slate-900">
                          {entry.authorName}
                        </span>
                        <span className="text-slate-300" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-xs text-slate-500">
                          {entry.authorRole}
                        </span>
                      </div>
                      <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-slate-500 mt-1">
                        <StarDisplay rating={entry.rating} />
                        <span className="font-mono tabular-nums text-slate-700 font-medium">
                          {entry.rating}.0
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{entry.category}</span>
                        {entry.itemReference && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums text-slate-600">
                              Ref {entry.itemReference}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <span className="font-mono tabular-nums text-xs text-slate-400 shrink-0">
                      {entry.createdAt.slice(0, 10)}
                    </span>
                  </div>

                  <p className="text-sm text-slate-700 leading-relaxed">
                    {entry.comment}
                  </p>

                  <div className="pt-1">
                    <button
                      type="button"
                      disabled={upvotingId === entry.id}
                      onClick={() => void handleHelpful(entry.id)}
                      className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 transition-colors disabled:opacity-50"
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      <span>Helpful</span>
                      <span className="font-mono tabular-nums">
                        ({entry.helpfulCount})
                      </span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
