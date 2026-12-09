'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../lib/auth-context';
import { api } from '../../../lib/api';
import { ImageUploader } from '../../../components/ImageUploader';
import {
  Gift,
  Percent,
  Stamp,
  CheckCircle2,
  BarChart3,
  ArrowRight,
  Sparkles,
  QrCode,
} from 'lucide-react';

export default function ClientLoyaltyRewardPage() {
  const { business } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [campaignId, setCampaignId] = useState<string | undefined>(undefined);
  const [targetStamps, setTargetStamps] = useState<number>(5);
  const [rewardTypeInput, setRewardTypeInput] = useState<string>('Free Item');
  const [rewardTitle, setRewardTitle] = useState<string>('');
  const [bannerImage, setBannerImage] = useState<string>('');
  const [startDate, setStartDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState<string>('');

  const resolveBizId = () => {
    let targetBizId = business?.id;
    if (!targetBizId && typeof window !== 'undefined') {
      try {
        const storedBiz = localStorage.getItem('goldstamp_merchant_business');
        if (storedBiz) targetBizId = JSON.parse(storedBiz).id;
      } catch {}
    }
    return targetBizId || '';
  };

  useEffect(() => {
    async function load() {
      const targetBizId = resolveBizId();
      if (!targetBizId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      try {
        const res = await api.getCampaigns(targetBizId);
        if (res.success && res.data && res.data.length > 0) {
          const primary = res.data[0];
          const rule = primary.rules?.[0];
          const reward = primary.rewards?.[0];

          setCampaignId(primary.id);
          setTargetStamps(Number(rule?.conditionValue || primary.targetStamps || 5));
          setRewardTypeInput(
            (String(rule?.rewardType || '').includes('DISCOUNT') || String(reward?.type || '').includes('DISCOUNT'))
              ? 'Discount'
              : 'Free Item'
          );
          setRewardTitle(primary.rewardTitle || reward?.title || rule?.rewardValue || '');
          setBannerImage(primary.bannerImage || '');
          if (primary.startDate) {
            setStartDate(new Date(primary.startDate).toISOString().split('T')[0]);
          }
          if (primary.endDate) {
            setEndDate(new Date(primary.endDate).toISOString().split('T')[0]);
          }
        }
      } catch (err) {
        console.error('Failed to load reward setup:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [business]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSavedBanner(false);

    const targetBizId = resolveBizId();
    if (!targetBizId) {
      setError('Business session not found. Please sign in again.');
      return;
    }

    if (!rewardTitle.trim() || rewardTitle.trim().length < 2) {
      setError('Please enter what the customer gets (e.g. 1 Free Latte or 20% Off Bill).');
      return;
    }

    const derivedRewardType =
      rewardTypeInput.toLowerCase().includes('discount') || rewardTypeInput.includes('%')
        ? 'DISCOUNT_PERCENTAGE'
        : 'FREE_PRODUCT';

    if (endDate && startDate && endDate < startDate) {
      setError('End Date cannot be earlier than Start Date.');
      return;
    }

    setSaving(true);
    try {
      const res = await (api as any).saveBusinessRewardSetup(targetBizId, {
        campaignId,
        targetStamps,
        rewardType: derivedRewardType,
        rewardTitle: rewardTitle.trim(),
        bannerImage: bannerImage || undefined,
        startDate: startDate || undefined,
        endDate: endDate || null,
      });

      if (res.success) {
        if (res.data?.id) setCampaignId(res.data.id);
        setSavedBanner(true);
        setTimeout(() => setSavedBanner(false), 3500);
      } else {
        setError(res.error?.message || 'Failed to save reward setup.');
      }
    } catch (err: any) {
      setError(err.message || 'Error saving reward setup.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4 py-4 animate-pulse">
        <div className="h-10 w-64 bg-slate-200 rounded-xl" />
        <div className="h-96 bg-slate-200 rounded-3xl" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6 py-2">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl border border-slate-200/90 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-950 tracking-tight">
            Direct Visit Reward Setup
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Customers earn 1 stamp on every visit. Set how many visits unlock a free item or discount.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {campaignId && (
            <Link
              href={`/client/campaigns/${campaignId}`}
              className="bg-amber-50 hover:bg-amber-100 text-amber-900 font-bold text-xs px-3.5 py-2 rounded-xl border border-amber-200 flex items-center gap-1.5 transition"
            >
              <BarChart3 className="w-3.5 h-3.5 text-amber-600" />
              <span>View Customers &amp; Scans</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
          <Link
            href="/client/qr"
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-3.5 py-2 rounded-xl shadow-xs flex items-center gap-1.5 transition"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Counter Kiosk</span>
          </Link>
        </div>
      </div>

      {/* Main Setup Form + Live Card Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSave} className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 shadow-xs space-y-5">
          {savedBanner && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Reward setup saved! Customers will see this updated reward immediately.</span>
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* 1. Visits Required */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-900 block">
              How many visits for the reward?
            </label>
            <div className="flex items-center gap-2 flex-wrap">
              {[3, 5, 8, 10, 12].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setTargetStamps(num)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold transition border ${
                    targetStamps === num
                      ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50'
                  }`}
                >
                  {num} Visits
                </button>
              ))}
              <input
                type="number"
                min={2}
                max={50}
                value={targetStamps}
                onChange={(e) => setTargetStamps(Math.max(2, Math.min(50, parseInt(e.target.value, 10) || 2)))}
                className="w-20 px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold font-mono text-center focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          {/* 2. Reward Type Input Box */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-900 block">
              Reward Type
            </label>
            <input
              type="text"
              value={rewardTypeInput}
              onChange={(e) => setRewardTypeInput(e.target.value)}
              placeholder="e.g. Free Item, Discount, Cashback, Buy 1 Get 1"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-amber-500 focus:outline-none text-xs font-semibold text-slate-900 transition"
            />
          </div>

          {/* 3. Reward Description Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-900 block">
              What will the customer get?
            </label>
            <input
              type="text"
              required
              value={rewardTitle}
              onChange={(e) => setRewardTitle(e.target.value)}
              placeholder="e.g. 1 Free Latte or 20% Off Total Bill"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-amber-500 focus:outline-none text-xs font-semibold text-slate-900 transition"
            />
          </div>

          {/* 3.5 Offer Validity Time Period */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 block">
                Offer Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-amber-500 focus:outline-none text-xs font-semibold text-slate-900 transition"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-900 block">
                Offer End Date <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-amber-500 focus:outline-none text-xs font-semibold text-slate-900 transition"
              />
            </div>
          </div>

          {/* 4. Optional Cover Banner */}
          <div>
            <ImageUploader
              label="Loyalty Card Banner Photo (Optional)"
              value={bannerImage}
              onChange={setBannerImage}
              folder="campaigns"
              aspectRatio="video"
              hint="Shown on your customer's digital stamp card"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{saving ? 'Saving Setup...' : 'Save Direct Visit Reward'}</span>
          </button>
        </form>

        {/* Right Column: Live Customer Card Preview */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            Customer App Card Preview
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            {bannerImage && (
              <div className="h-32 w-full overflow-hidden bg-slate-100">
                <img src={bannerImage} alt="Banner Preview" className="w-full h-full object-cover" />
              </div>
            )}

            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 border border-amber-200 flex items-center justify-center font-bold">
                    <Stamp className="w-4 h-4" />
                  </div>
                  <div>
                    <div className="font-bold text-sm text-slate-950">
                      {business?.name || 'Your Venue'}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {targetStamps} Visits Stamp Card
                    </div>
                  </div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                  0/{targetStamps}
                </span>
              </div>

              <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/70">
                <div className="text-[10px] font-bold uppercase text-amber-700">
                  {rewardTypeInput || 'Loyalty Reward'}
                </div>
                <div className="text-sm font-bold text-slate-900 mt-0.5">
                  {rewardTitle || 'Enter reward above...'}
                </div>
                <div className="text-[11px] text-amber-800 mt-1 font-medium">
                  Valid: {startDate || 'Today'} – {endDate || 'Ongoing'}
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2">
                {Array.from({ length: Math.min(targetStamps, 10) }).map((_, i) => (
                  <div
                    key={i}
                    className={`aspect-square rounded-xl border flex items-center justify-center text-xs font-bold ${
                      i === 0
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    {i === 0 ? '✓' : i + 1}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
