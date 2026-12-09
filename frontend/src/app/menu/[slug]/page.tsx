'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { api } from '../../../lib/api';
import { getIndustryCatalogMeta } from '../../../lib/industryCatalog';
import { GoogleIcon, InstagramIcon, FacebookIcon, YouTubeIcon } from '../../../components/BrandIcons';
import VenueReviewWidget from '../../../components/VenueReviewWidget';
import {
  MapPin,
  ExternalLink,
  UtensilsCrossed,
  ArrowRight,
  Gift,
  QrCode,
  Star,
} from 'lucide-react';

export default function StandaloneTableMenuPage() {
  const params = useParams();
  const searchParams = useSearchParams();
  const slug = params.slug as string;
  const tableFromQr = searchParams.get('table') || '';

  const [business, setBusiness] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [socialLinks, setSocialLinks] = useState<any>({});
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [reviewSummary, setReviewSummary] = useState<{ averageRating: number; totalReviews: number }>({
    averageRating: 0,
    totalReviews: 0,
  });

  useEffect(() => {
    async function load() {
      if (!slug) return;
      setLoading(true);
      try {
        const res = await api.getBusinessBySlug(slug);
        if (res.success && res.data) {
          const biz = res.data;
          setBusiness(biz);
          const [catRes, linkRes, revRes] = await Promise.all([
            api.getBusinessCatalog(biz.id),
            api.getBusinessSocialLinks(biz.id),
            api.getBusinessReviews(biz.id),
          ]);
          if (catRes.success && Array.isArray(catRes.data)) {
            setItems(catRes.data.filter((i: any) => i.available !== false));
          }
          if (linkRes.success && linkRes.data) {
            setSocialLinks(linkRes.data);
          }
          if (revRes.success && revRes.data) {
            setReviewSummary({
              averageRating: revRes.data.averageRating || 0,
              totalReviews: revRes.data.totalReviews || 0,
            });
          }
        }
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [slug]);

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 space-y-4">
        <div className="h-20 rounded-2xl bg-slate-200 animate-pulse" />
        <div className="h-36 rounded-2xl bg-slate-200 animate-pulse" />
      </div>
    );
  }

  if (!business) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center space-y-2">
        <h1 className="text-xl font-bold text-slate-900">Menu Not Found</h1>
        <p className="text-xs text-slate-500">Please scan the table QR code again.</p>
      </div>
    );
  }

  const meta = getIndustryCatalogMeta(business);
  const activeCampaign = business?.activeCampaign || business?.campaigns?.[0];
  const targetStamps = Number(
    activeCampaign?.rules?.[0]?.conditionValue ||
      activeCampaign?.targetStamps ||
      activeCampaign?.targetVisits ||
      5
  );
  const rewardTitle =
    activeCampaign?.rewards?.[0]?.title ||
    activeCampaign?.rewardTitle ||
    'Free Loyalty Reward';
  const categories = Array.from(new Set(items.map((i) => i.category || 'Popular')));
  const visibleCategories =
    selectedCategory === 'ALL' ? categories : categories.filter((c) => c === selectedCategory);

  return (
    <div className="min-h-screen bg-slate-50 pb-14">
      {/* Standalone Brand Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-2xl mx-auto px-4 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-slate-950 text-amber-400 flex items-center justify-center font-black text-sm overflow-hidden shrink-0 border border-slate-200">
              {business.logo ? (
                <img src={business.logo} alt={business.name} className="w-full h-full object-cover" />
              ) : (
                business.name.substring(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <h1 className="font-black text-slate-950 text-lg leading-tight truncate">
                {business.name}
              </h1>
              <div className="flex items-center gap-2 text-[11px] text-slate-500 flex-wrap">
                {business.city && (
                  <span className="flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {business.city}
                  </span>
                )}
                <span>·</span>
                <span className="font-semibold text-amber-700">{meta.catalogTitle}</span>
                {reviewSummary.totalReviews > 0 && (
                  <>
                    <span>·</span>
                    <span className="inline-flex items-center gap-0.5 font-black text-slate-800">
                      <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                      {reviewSummary.averageRating} ({reviewSummary.totalReviews})
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {tableFromQr && (
            <span className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs shrink-0 shadow-2xs">
              {tableFromQr.toLowerCase().includes('table') || tableFromQr.toLowerCase().includes('court')
                ? tableFromQr
                : `Table ${tableFromQr}`}
            </span>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 space-y-6">
        {/* Loyalty Offer Showcase + GoldStamp Registration CTA */}
        <section className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-amber-50 via-white to-amber-50/70 border border-amber-300 shadow-2xs space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-black uppercase tracking-wider text-amber-800">
                Loyalty Reward · {targetStamps} Visits
              </div>
              <div className="text-sm sm:text-base font-black text-slate-950">
                Get: {rewardTitle}
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Join GoldStamp once and scan the Counter QR at payment to collect your stamp!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Link
              href="/register"
              className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-900 text-amber-400 font-bold text-xs inline-flex items-center gap-1.5 transition"
            >
              <span>Join GoldStamp &amp; Collect Stamps</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/checkin"
              className="px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 font-bold text-xs inline-flex items-center gap-1.5 hover:bg-amber-100/50 transition"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Scan Counter QR</span>
            </Link>
          </div>
        </section>

        {/* Horizontal Category Filter Pills */}
        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap transition ${
                selectedCategory === 'ALL'
                  ? 'bg-amber-500 text-slate-950 border-amber-500'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              All ({items.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border whitespace-nowrap transition ${
                  selectedCategory === cat
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}

        {/* View-Only Category-wise Menu Sections */}
        {items.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
            <UtensilsCrossed className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-800">{meta.emptyNote}</p>
          </div>
        ) : (
          <div className="space-y-6">
            {visibleCategories.map((cat) => {
              const catItems = items.filter((i) => (i.category || 'Popular') === cat);
              return (
                <section key={cat} className="space-y-2.5">
                  <div className="flex items-center justify-between px-1">
                    <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                      {cat}
                    </h2>
                    <span className="text-[11px] font-semibold text-slate-400">
                      {catItems.length} item{catItems.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {catItems.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <h3 className="font-bold text-slate-950 text-sm truncate">{item.name}</h3>
                              {item.badge && (
                                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black uppercase tracking-wider shrink-0">
                                  ★ {item.badge}
                                </span>
                              )}
                            </div>
                            {item.description && (
                              <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{item.description}</p>
                            )}
                          </div>
                        </div>

                        <div className="text-sm font-black text-slate-950 shrink-0 pl-2">
                          ₹{Number(item.price || 0).toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        )}

        {/* Smart Star Rating & Reviews */}
        <VenueReviewWidget
          businessId={business.id}
          businessName={business.name}
          googleReviewUrl={socialLinks.googleReviewUrl}
          onSummaryLoaded={setReviewSummary}
        />

        {/* Google Review & Social Follow Footer */}
        {(socialLinks.googleReviewUrl ||
          socialLinks.instagramUrl ||
          socialLinks.facebookUrl ||
          socialLinks.youtubeUrl) && (
          <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
            <p className="text-xs font-bold text-slate-700">Enjoyed your visit? Rate &amp; follow us:</p>
            <div className="flex flex-wrap gap-2">
              {socialLinks.googleReviewUrl && (
                <a
                  href={socialLinks.googleReviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-900 text-xs font-bold"
                >
                  <GoogleIcon className="w-4 h-4" />
                  <span>Rate Us on Google</span>
                  <ExternalLink className="w-3 h-3 text-slate-400" />
                </a>
              )}
              {socialLinks.instagramUrl && (
                <a
                  href={socialLinks.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 hover:bg-pink-50 border border-slate-200 text-slate-900 text-xs font-bold"
                >
                  <InstagramIcon className="w-4 h-4" />
                  <span>Instagram</span>
                </a>
              )}
              {socialLinks.facebookUrl && (
                <a
                  href={socialLinks.facebookUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 text-slate-900 text-xs font-bold"
                >
                  <FacebookIcon className="w-4 h-4" />
                  <span>Facebook</span>
                </a>
              )}
              {socialLinks.youtubeUrl && (
                <a
                  href={socialLinks.youtubeUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 hover:bg-rose-50 border border-slate-200 text-slate-900 text-xs font-bold"
                >
                  <YouTubeIcon className="w-4 h-4" />
                  <span>YouTube</span>
                </a>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
