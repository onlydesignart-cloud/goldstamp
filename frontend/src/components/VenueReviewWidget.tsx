'use client';

import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { api } from '../lib/api';
import { GoogleIcon } from './BrandIcons';
import { Star, CheckCircle2, ExternalLink, MessageSquare } from 'lucide-react';

interface Props {
  businessId: string;
  businessName: string;
  googleReviewUrl?: string;
  onSummaryLoaded?: (summary: { averageRating: number; totalReviews: number }) => void;
}

export default function VenueReviewWidget({
  businessId,
  businessName,
  googleReviewUrl,
  onSummaryLoaded,
}: Props) {
  const [summary, setSummary] = useState<any>({
    averageRating: 0,
    totalReviews: 0,
    breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    reviews: [],
  });
  const [rating, setRating] = useState<number>(5);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [customerName, setCustomerName] = useState('');
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedEntry, setSubmittedEntry] = useState<any>(null);

  const loadReviews = async () => {
    if (!businessId) return;
    const res = await api.getBusinessReviews(businessId);
    if (res.success && res.data) {
      setSummary(res.data);
      if (onSummaryLoaded) {
        onSummaryLoaded({
          averageRating: res.data.averageRating,
          totalReviews: res.data.totalReviews,
        });
      }
    }
  };

  useEffect(() => {
    loadReviews();
  }, [businessId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessId || !customerName.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.submitBusinessReview(businessId, {
        customerName: customerName.trim(),
        rating,
        comment: comment.trim(),
      });
      if (res.success && res.data) {
        setSubmittedEntry(res.data.entry);
        setSummary(res.data.summary);
        if (onSummaryLoaded) {
          onSummaryLoaded({
            averageRating: res.data.summary.averageRating,
            totalReviews: res.data.summary.totalReviews,
          });
        }
        if (rating >= 4) {
          try {
            confetti({ particleCount: 70, spread: 65, origin: { y: 0.7 } });
          } catch {}
          if (comment.trim() && typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(comment.trim()).catch(() => {});
          }
        }
        setComment('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const publicReviews = (summary.reviews || []).filter((r: any) => Number(r.rating) >= 4);

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
            Customer Ratings &amp; Reviews
          </span>
          <h2 className="text-lg font-black text-slate-950 mt-1.5">
            Rate Your Experience at {businessName}
          </h2>
        </div>

        <div className="flex items-center gap-3 bg-amber-50/70 border border-amber-200 rounded-2xl px-4 py-2.5 shrink-0">
          <div className="text-2xl font-black text-slate-950 tabular-nums">
            {summary.totalReviews > 0 ? summary.averageRating : 'New'}
          </div>
          <div>
            <div className="flex items-center gap-0.5">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-3.5 h-3.5 ${
                    s <= Math.round(summary.averageRating || 0)
                      ? 'text-amber-500 fill-amber-500'
                      : 'text-slate-300'
                  }`}
                />
              ))}
            </div>
            <div className="text-[11px] font-semibold text-slate-600">
              {summary.totalReviews} {summary.totalReviews === 1 ? 'Review' : 'Reviews'}
            </div>
          </div>
        </div>
      </div>

      {/* Star-wise Breakdown */}
      {summary.totalReviews > 0 && (
        <div className="grid grid-cols-5 gap-2 text-center">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = summary.breakdown?.[star] || 0;
            const pct = Math.round((count / summary.totalReviews) * 100);
            return (
              <div key={star} className="p-2 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-[11px] font-black text-slate-800">{star}★</div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden my-1">
                  <div className="h-full bg-amber-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <div className="text-[10px] font-semibold text-slate-500">{count}</div>
              </div>
            );
          })}
        </div>
      )}

      {/* Submission Result: Smart 4-5★ Google Redirect vs 1-3★ Private Feedback */}
      {submittedEntry ? (
        submittedEntry.rating >= 4 ? (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-3">
            <div className="flex items-center gap-2 text-sm font-black text-emerald-950">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Thank you for your {submittedEntry.rating}★ rating!</span>
            </div>
            {googleReviewUrl ? (
              <div className="space-y-2">
                <p className="text-xs text-emerald-800">
                  Help {businessName} grow — post your review on Google Maps in 1 tap (your review text is copied!):
                </p>
                <a
                  href={googleReviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-emerald-300 text-slate-950 font-bold text-xs shadow-xs transition"
                >
                  <GoogleIcon className="w-4 h-4" />
                  <span>Post on Google Reviews</span>
                  <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
                </a>
              </div>
            ) : (
              <p className="text-xs text-emerald-800">
                Your genuine review is now live on {businessName}&apos;s page!
              </p>
            )}
          </div>
        ) : (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 space-y-1.5">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
              <MessageSquare className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Feedback Sent Privately to Management</span>
            </div>
            <p className="text-xs text-amber-900">
              Thank you for letting us know. Your feedback has been sent directly to {businessName}&apos;s owner so we can improve!
            </p>
          </div>
        )
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3 bg-slate-50/80 border border-slate-200/80 rounded-2xl p-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-800">Tap to Rate:</span>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= (hoverRating || rating);
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    onClick={() => setRating(star)}
                    className="p-1 transition transform hover:scale-110"
                    aria-label={`${star} stars`}
                  >
                    <Star
                      className={`w-7 h-7 ${
                        active ? 'text-amber-500 fill-amber-500' : 'text-slate-300'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Your Name *"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
            <input
              type="text"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Write a quick review (optional)..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition disabled:opacity-50"
            >
              {submitting ? 'Submitting...' : `Submit ${rating}★ Review`}
            </button>
          </div>
        </form>
      )}

      {/* Recent Genuine 4-5★ Reviews */}
      {publicReviews.length > 0 && (
        <div className="space-y-2.5 pt-1">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Recent Customer Reviews
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {publicReviews.slice(0, 4).map((rev: any) => (
              <div key={rev.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-900 text-xs truncate">{rev.customerName}</span>
                  <span className="inline-flex items-center gap-0.5 text-[11px] font-black text-amber-600 shrink-0">
                    {rev.rating}★
                  </span>
                </div>
                {rev.comment && <p className="text-[11px] text-slate-600 line-clamp-2">{rev.comment}</p>}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
