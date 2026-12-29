import React, { useEffect, useState } from 'react';
import { Loader2, MessageSquare, Pencil, Star, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function ProductReviews({ productId }) {
  const {
    isApiMode,
    isLoggedIn,
    customer,
    loadProductReviews,
    submitProductReview,
    updateProductReview,
    deleteProductReview,
  } = useStore();

  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);

  useEffect(() => {
    if (!productId || !isApiMode) return;
    let active = true;
    setLoading(true);
    setError('');
    loadProductReviews(productId)
      .then((res) => {
        if (!active) return;
        if (res?.ok) {
          setReviews(res.data || []);
        } else {
          setError(res?.message || 'Unable to load reviews from backend.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [productId, isApiMode, loadProductReviews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSubmitting(true);
    setError('');

    const res = editingId
      ? await updateProductReview(editingId, { rating, comment: comment.trim() })
      : await submitProductReview(productId, { rating, comment: comment.trim() });

    if (res?.ok) {
      const refreshed = await loadProductReviews(productId);
      if (refreshed?.ok) setReviews(refreshed.data || []);
      setComment('');
      setRating(5);
      setEditingId(null);
    } else {
      setError(res?.message || 'Could not save review.');
    }
    setSubmitting(false);
  };

  const handleDelete = async (reviewId) => {
    const res = await deleteProductReview(reviewId);
    if (res?.ok) {
      setReviews((prev) => prev.filter((r) => (r._id || r.id) !== reviewId));
    } else {
      setError(res?.message || 'Could not delete review.');
    }
  };

  const startEdit = (review) => {
    setEditingId(review._id || review.id);
    setRating(Number(review.rating || 5));
    setComment(review.comment || '');
  };

  return (
    <section className="mt-12 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <h2 className="flex items-center gap-2 text-xl font-extrabold text-slate-900">
          <MessageSquare className="h-5 w-5 text-brand-600" />
          Customer Reviews
        </h2>
        <span className="text-xs font-medium text-slate-500">
          {isApiMode ? `${reviews.length} review${reviews.length === 1 ? '' : 's'}` : 'Connect backend for live reviews'}
        </span>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      {isApiMode && isLoggedIn && (
        <form onSubmit={handleSubmit} className="mt-5 space-y-3 rounded-2xl bg-slate-50 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-700">Your Rating:</span>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-0.5"
                aria-label={`Rate ${star} star`}
              >
                <Star
                  className={`h-5 w-5 ${
                    star <= rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                  }`}
                />
              </button>
            ))}
          </div>
          <textarea
            rows={3}
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Share your honest experience with this product..."
            className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm focus:border-brand-500 focus:outline-none"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2 text-xs font-semibold text-white transition hover:bg-brand-700 disabled:bg-slate-300"
            >
              {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingId ? 'Update Review' : 'Submit Review'}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={() => {
                  setEditingId(null);
                  setComment('');
                  setRating(5);
                }}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-600"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      )}

      <div className="mt-5">
        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading reviews...
          </div>
        ) : !isApiMode ? (
          <p className="py-4 text-sm text-slate-500">
            Live product reviews load from <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs">GET /api/v1/reviews/product/:productId</code> once the backend server is running.
          </p>
        ) : reviews.length === 0 ? (
          <p className="py-6 text-sm text-slate-500">
            No reviews yet. Be the first customer to review this product.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {reviews.map((rev) => {
              const revId = rev._id || rev.id;
              const ownerId = rev.user?._id || rev.user?.id || rev.user;
              const isOwner = Boolean(customer?.id && ownerId && String(ownerId) === String(customer.id));
              return (
                <div key={revId} className="py-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {rev.user?.name || 'Customer'}
                      </p>
                      <div className="mt-1 flex items-center gap-1">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-3.5 w-3.5 ${
                              s <= Number(rev.rating || 0)
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                    {isOwner && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEdit(rev)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-brand-600"
                          aria-label="Edit review"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(revId)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          aria-label="Delete review"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{rev.comment}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
