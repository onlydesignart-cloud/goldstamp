'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../lib/auth-context';
import { api } from '../../../lib/api';
import { Star, MessageSquare, RefreshCw } from 'lucide-react';

export default function ClientReviewsPage() {
  const { business } = useAuth();
  const [data, setData] = useState<any>({
    averageRating: 0,
    totalReviews: 0,
    breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    reviews: [],
  });
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'PUBLIC' | 'PRIVATE'>('ALL');

  let targetBizId = business?.id;
  if (!targetBizId && typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('goldstamp_merchant_business');
      if (stored) targetBizId = JSON.parse(stored).id;
    } catch {}
  }

  const loadReviews = async () => {
    if (!targetBizId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.getBusinessReviews(targetBizId);
      if (res.success && res.data) {
        setData(res.data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [targetBizId]);

  const reviews: any[] = data.reviews || [];
  const filtered = reviews.filter((r) => {
    if (filter === 'PUBLIC') return !r.isPrivateFeedback && Number(r.rating) >= 4;
    if (filter === 'PRIVATE') return r.isPrivateFeedback || Number(r.rating) <= 3;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Star className="w-6 h-6 text-amber-500 fill-amber-500" />
            Customer Reviews &amp; Feedback
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            4–5★ ratings appear publicly and invite customers to Google Reviews; 1–3★ ratings stay private here for your team.
          </p>
        </div>

        <button
          onClick={loadReviews}
          className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Rating Summary + Star Breakdown */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center shadow-xs">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-center text-2xl font-black text-amber-700">
            {data.totalReviews > 0 ? data.averageRating : '—'}
          </div>
          <div>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((s) => (
                <Star
                  key={s}
                  className={`w-4 h-4 ${
                    s <= Math.round(data.averageRating || 0)
                      ? 'text-amber-500 fill-amber-500'
                      : 'text-slate-200'
                  }`}
                />
              ))}
            </div>
            <p className="text-xs font-bold text-slate-800 mt-1">
              {data.totalReviews} Total {data.totalReviews === 1 ? 'Review' : 'Reviews'}
            </p>
          </div>
        </div>

        <div className="md:col-span-2 grid grid-cols-5 gap-2 text-center">
          {[5, 4, 3, 2, 1].map((star) => {
            const count = data.breakdown?.[star] || 0;
            const pct = data.totalReviews > 0 ? Math.round((count / data.totalReviews) * 100) : 0;
            return (
              <div key={star} className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                <div className="text-xs font-black text-slate-900">{star}★</div>
                <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden my-1.5">
                  <div className="h-full bg-amber-500 rounded-full" style={{ width: `${pct}%` }} />
                </div>
                <div className="text-[11px] font-bold text-slate-500">{count}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setFilter('ALL')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
            filter === 'ALL'
              ? 'bg-amber-500 text-slate-950 border-amber-500'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          All ({reviews.length})
        </button>
        <button
          onClick={() => setFilter('PUBLIC')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
            filter === 'PUBLIC'
              ? 'bg-amber-500 text-slate-950 border-amber-500'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          Public (4–5★)
        </button>
        <button
          onClick={() => setFilter('PRIVATE')}
          className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
            filter === 'PRIVATE'
              ? 'bg-amber-500 text-slate-950 border-amber-500'
              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
          }`}
        >
          Private Feedback (1–3★)
        </button>
      </div>

      {/* Reviews List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading reviews...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500 space-y-2">
            <MessageSquare className="w-7 h-7 text-slate-300 mx-auto" />
            <p>No reviews in this filter yet.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((rev) => (
              <div
                key={rev.id}
                className={`p-5 space-y-1.5 ${
                  rev.isPrivateFeedback ? 'bg-amber-50/40' : 'bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 text-sm">{rev.customerName}</span>
                    {rev.isPrivateFeedback ? (
                      <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-200 text-[10px] font-bold">
                        Private Feedback
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                        Public Review
                      </span>
                    )}
                  </div>
                  <span className="text-sm font-black text-amber-600 shrink-0">{rev.rating}★</span>
                </div>
                {rev.comment && <p className="text-xs text-slate-700 leading-relaxed">{rev.comment}</p>}
                <p className="text-[11px] text-slate-400">
                  {new Date(rev.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
