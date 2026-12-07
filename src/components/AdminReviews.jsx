import { useState, useEffect } from 'react';
import { Star, Trash2, ShieldAlert, Search, Loader2, RefreshCw } from 'lucide-react';
import { useToast } from '../context/toastContextValue';
import { awsService } from '../services/awsService';
import { awsClient } from '../services/awsService';

// Map a Trade record that has a rating into a review UI shape
const mapTradeToReview = (trade) => ({
  id:      trade.id,
  tradeId: trade.tradeId || trade.id?.slice(0, 10)?.toUpperCase() || 'TRD-???',
  buyer:   trade.buyerName  || trade.buyerId  || 'Buyer',
  seller:  trade.sellerName || trade.sellerId || 'Seller',
  rating:  Number(trade.rating || trade.buyerRating || trade.score || 0),
  comment: trade.review || trade.buyerReview || trade.comment || trade.feedback || '(No comment)',
  date:    trade.createdAt
    ? new Date(trade.createdAt).toISOString().split('T')[0]
    : trade.updatedAt?.split('T')[0] || '—',
  flagged: trade.rating <= 2 || trade.flagged === true,
});

export default function AdminReviews() {
  const { addToast } = useToast();
  const [reviews, setReviews]   = useState([]);
  const [loading, setLoading]   = useState(true);
  const [search, setSearch]     = useState('');

  /* ── Fetch real reviews from AWS Trades ── */
  const fetchReviewsData = async () => {
    try {
      const trades = await awsService.fetchTrades();
      // Only include trades that have an actual rating or review
      const rated = (trades || []).filter(t =>
        t.rating != null || t.buyerRating != null || t.review || t.buyerReview || t.comment || t.feedback
      );
      setReviews(rated.map(mapTradeToReview));
    } catch (err) {
      console.error('[AdminReviews] AWS fetch error:', err);
      addToast('error', 'Failed to load reviews from AWS.');
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  const loadReviews = () => {
    setLoading(true);
    return fetchReviewsData();
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const trades = await awsService.fetchTrades();
        const rated = (trades || []).filter(t =>
          t.rating != null || t.buyerRating != null || t.review || t.buyerReview || t.comment || t.feedback
        );
        if (active) setReviews(rated.map(mapTradeToReview));
      } catch (err) {
        console.error('[AdminReviews] AWS fetch error:', err);
        if (active) {
          addToast('error', 'Failed to load reviews from AWS.');
          setReviews([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ── Delete: clear review fields on the Trade record ── */
  const handleDelete = async (id) => {
    if (!window.confirm('Permanently delete this review?')) return;
    // Optimistic removal
    setReviews(prev => prev.filter(r => r.id !== id));
    try {
      await awsClient.models.Trade.update({
        id,
        rating:      null,
        buyerRating: null,
        review:      null,
        buyerReview: null,
        comment:     null,
        feedback:    null,
      });
      addToast('success', 'Review deleted from AWS successfully.');
    } catch (err) {
      console.error('[AdminReviews] Delete error:', err);
      addToast('error', 'Deleted locally but AWS sync failed. Refresh to re-check.');
    }
  };

  const filtered = reviews.filter(r =>
    r.buyer.toLowerCase().includes(search.toLowerCase()) ||
    r.seller.toLowerCase().includes(search.toLowerCase()) ||
    r.comment.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="p-8 space-y-8 bg-slate-50/30 dark:bg-transparent min-h-full">

      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-white/5 pb-8">
        <div>
          <h2 className="text-slate-900 dark:text-white font-black text-3xl tracking-tighter leading-none">Review Moderation</h2>
          <p className="text-slate-400 dark:text-zinc-500 text-sm mt-3 font-semibold tracking-wide">
            Live buyer ratings pulled from AWS — monitor and remove fraudulent reviews.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Refresh */}
          <button
            onClick={loadReviews}
            disabled={loading}
            className="p-2 rounded-xl bg-white dark:bg-white/5 border border-slate-200 dark:border-white/10 text-slate-500 dark:text-zinc-400 hover:text-indigo-500 transition-colors disabled:opacity-40"
            title="Refresh from AWS"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
          </button>
          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search reviews..."
              className="pl-9 pr-4 py-2 bg-white dark:bg-[#1a1a1a] border border-slate-200 dark:border-white/10 rounded-xl text-xs font-medium w-full md:w-64 outline-none focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
            />
          </div>
        </div>
      </div>

      {/* Stats row */}
      {!loading && reviews.length > 0 && (
        <div className="flex gap-4 flex-wrap">
          {[
            { label: 'Total Reviews',  val: reviews.length,                              color: 'text-indigo-500' },
            { label: 'Flagged (≤2★)',  val: reviews.filter(r => r.flagged).length,       color: 'text-red-500'    },
            { label: 'Avg. Rating',    val: (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1) + ' ★', color: 'text-amber-500' },
          ].map(stat => (
            <div key={stat.label} className="bg-white dark:bg-[#1a1a1a] border border-slate-100 dark:border-white/5 rounded-xl px-5 py-3 shadow-sm">
              <p className={`text-xl font-black ${stat.color}`}>{stat.val}</p>
              <p className="text-[11px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>
      )}

      {/* Review cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {loading ? (
          <div className="col-span-full py-20 flex flex-col items-center gap-3 text-slate-400">
            <Loader2 className="animate-spin text-indigo-500" size={32} />
            <p className="text-xs font-semibold">Loading reviews from AWS...</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="col-span-full py-20 text-center text-slate-400 font-bold uppercase tracking-widest text-xs">
            {reviews.length === 0
              ? 'No reviews found in AWS. Reviews appear here after buyers rate a completed trade.'
              : 'No reviews match your search.'
            }
          </div>
        ) : (
          filtered.map(review => (
            <div
              key={review.id}
              className={`bg-white dark:bg-[#1a1a1a] border rounded-2xl p-6 shadow-sm flex flex-col transition-all hover:shadow-md ${
                review.flagged
                  ? 'border-red-200 dark:border-red-500/30'
                  : 'border-slate-200 dark:border-white/5'
              }`}
            >
              <div className="flex justify-between items-start mb-4">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {review.buyer} <span className="text-slate-400 font-medium">rated</span> {review.seller}
                  </p>
                  <p className="text-[10px] text-slate-500 dark:text-zinc-600 font-mono mt-1">
                    Trade: {review.tradeId} • {review.date}
                  </p>
                </div>
                {review.flagged && (
                  <span className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-red-600 bg-red-50 dark:bg-red-500/10 px-2 py-1 rounded-md">
                    <ShieldAlert size={10} /> Flagged
                  </span>
                )}
              </div>

              {/* Stars */}
              <div className="flex gap-1 mb-3">
                {[1, 2, 3, 4, 5].map(star => (
                  <Star
                    key={star}
                    size={14}
                    className={star <= review.rating
                      ? 'fill-amber-400 text-amber-400'
                      : 'fill-slate-100 text-slate-200 dark:fill-white/5 dark:text-white/5'
                    }
                  />
                ))}
                <span className="text-xs text-slate-400 dark:text-zinc-500 font-bold ml-1">{review.rating}/5</span>
              </div>

              <p className="text-sm text-slate-700 dark:text-zinc-300 italic mb-6 flex-1">
                "{review.comment}"
              </p>

              <div className="pt-4 border-t border-slate-100 dark:border-white/5 flex justify-end">
                <button
                  onClick={() => handleDelete(review.id)}
                  className="px-4 py-2 bg-rose-50 dark:bg-rose-500/10 text-rose-600 dark:text-rose-400 hover:bg-rose-600 hover:text-white dark:hover:bg-rose-600 dark:hover:text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1"
                >
                  <Trash2 size={12} /> Delete Review
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
