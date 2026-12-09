'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import confetti from 'canvas-confetti';
import { api } from '../../../lib/api';
import { getIndustryCatalogMeta } from '../../../lib/industryCatalog';
import { GoogleIcon, InstagramIcon, FacebookIcon, YouTubeIcon } from '../../../components/BrandIcons';
import VenueReviewWidget from '../../../components/VenueReviewWidget';
import {
  Plus,
  Minus,
  ShoppingBag,
  CheckCircle2,
  MapPin,
  ExternalLink,
  UtensilsCrossed,
  X,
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
  const [cart, setCart] = useState<Record<string, number>>({});

  // Bottom Confirm Order Modal
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [tableNumber, setTableNumber] = useState(tableFromQr);

  const [submitting, setSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<any>(null);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [reviewSummary, setReviewSummary] = useState<{ averageRating: number; totalReviews: number }>({
    averageRating: 0,
    totalReviews: 0,
  });

  useEffect(() => {
    if (tableFromQr) setTableNumber(tableFromQr);
  }, [tableFromQr]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const savedName = localStorage.getItem('gs_table_cust_name');
      const savedPhone = localStorage.getItem('gs_table_cust_phone');
      if (savedName) setCustomerName(savedName);
      if (savedPhone) setCustomerPhone(savedPhone);
    }
  }, []);

  useEffect(() => {
    async function load() {
      if (!slug) return;
      setLoading(true);
      try {
        const res = await api.getBusinessBySlug(slug);
        if (res.success && res.data) {
          const biz = res.data;
          setBusiness(biz);
          const [catRes, linkRes] = await Promise.all([
            api.getBusinessCatalog(biz.id),
            api.getBusinessSocialLinks(biz.id),
          ]);
          if (catRes.success && Array.isArray(catRes.data)) {
            setItems(catRes.data.filter((i: any) => i.available !== false));
          }
          if (linkRes.success && linkRes.data) {
            setSocialLinks(linkRes.data);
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

  const updateQty = (itemId: string, delta: number) => {
    setCart((prev) => {
      const next = (prev[itemId] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[itemId];
        return copy;
      }
      return { ...prev, [itemId]: next };
    });
  };

  const cartEntries = Object.entries(cart)
    .map(([itemId, qty]) => {
      const item = items.find((i) => i.id === itemId);
      if (!item) return null;
      return { itemId, name: item.name, price: Number(item.price || 0), qty };
    })
    .filter(Boolean) as { itemId: string; name: string; price: number; qty: number }[];

  const totalCount = cartEntries.reduce((s, e) => s + e.qty, 0);
  const totalAmount = cartEntries.reduce((s, e) => s + e.price * e.qty, 0);

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartEntries.length === 0 || !customerName.trim()) return;
    setSubmitting(true);
    setOrderError(null);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('gs_table_cust_name', customerName.trim());
        if (customerPhone.trim()) localStorage.setItem('gs_table_cust_phone', customerPhone.trim());
      }
      const res = await api.createBusinessOrder({
        businessId: business.id,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        locationNote: tableNumber.trim() || 'Counter / Walk-in',
        items: cartEntries,
      });
      if (res.success && res.data) {
        setOrderSuccess(res.data);
        setCart({});
        setCheckoutOpen(false);
        try {
          confetti({
            particleCount: 90,
            spread: 75,
            origin: { y: 0.6 },
          });
        } catch {}
      } else {
        setOrderError(res.error?.message || 'Could not confirm order. Please try again.');
      }
    } catch (err: any) {
      setOrderError(err?.message || 'Failed to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-32">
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
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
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

          {tableNumber && (
            <span className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950 font-black text-xs shrink-0 shadow-2xs">
              {tableNumber.toLowerCase().includes('table') || tableNumber.toLowerCase().includes('court')
                ? tableNumber
                : `Table ${tableNumber}`}
            </span>
          )}
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-5 space-y-6">
        {/* Order Confirmed Banner + GoldStamp DB Hook */}
        {orderSuccess && (
          <div className="p-4 sm:p-5 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 space-y-3 shadow-xs">
            <div className="space-y-1">
              <div className="font-black text-sm flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Order Confirmed!</span>
              </div>
              <p className="text-xs text-emerald-800">
                Thank you <strong>{orderSuccess.customerName}</strong>! Your order for{' '}
                <strong>{orderSuccess.locationNote || 'Counter'}</strong> (₹
                {Number(orderSuccess.totalAmount || 0).toLocaleString()}) has been sent. Our waiter will confirm at your table shortly.
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-300 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                  <Gift className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase tracking-wider text-amber-800">
                    Earn Free Rewards on GoldStamp
                  </div>
                  <div className="text-xs font-bold text-slate-950">
                    Collect {targetStamps} stamps → Get: {rewardTitle}
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Register once with your Name, Mobile &amp; Email on GoldStamp and scan the Counter QR at payment to collect your stamp!
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Link
                  href="/register"
                  className="px-4 py-2 rounded-xl bg-slate-950 hover:bg-slate-900 text-amber-400 font-bold text-xs inline-flex items-center gap-1.5 transition"
                >
                  <span>Join GoldStamp &amp; Claim Stamp</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  href="/checkin"
                  className="px-3.5 py-2 rounded-xl bg-white border border-amber-300 text-amber-900 font-bold text-xs inline-flex items-center gap-1.5 hover:bg-amber-100/50 transition"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Already Registered? Scan QR</span>
                </Link>
              </div>
            </div>
          </div>
        )}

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

        {/* Category-wise Menu Sections */}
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
                    {catItems.map((item) => {
                      const qty = cart[item.id] || 0;
                      return (
                        <div
                          key={item.id}
                          className={`p-3.5 rounded-2xl border bg-white flex items-center justify-between gap-3 transition ${
                            qty > 0 ? 'border-amber-400 ring-1 ring-amber-300/60' : 'border-slate-200'
                          }`}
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
                                <p className="text-[11px] text-slate-500 line-clamp-1">{item.description}</p>
                              )}
                              <p className="text-sm font-black text-slate-900 mt-1">
                                ₹{Number(item.price || 0).toLocaleString()}
                              </p>
                            </div>
                          </div>

                          <div className="shrink-0">
                            {qty === 0 ? (
                              <button
                                type="button"
                                onClick={() => updateQty(item.id, 1)}
                                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 transition"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                Add
                              </button>
                            ) : (
                              <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-300 rounded-xl px-2 py-1.5">
                                <button
                                  type="button"
                                  onClick={() => updateQty(item.id, -1)}
                                  className="p-1 text-slate-800"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>
                                <span className="text-xs font-black text-slate-950 min-w-[16px] text-center">
                                  {qty}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateQty(item.id, 1)}
                                  className="p-1 text-slate-800"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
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

      {/* Sticky Bottom Order Bar */}
      {totalCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 shadow-2xl">
          <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-bold text-slate-500">
                {totalCount} item{totalCount === 1 ? '' : 's'} selected
              </div>
              <div className="text-base font-black text-slate-950">
                ₹{totalAmount.toLocaleString()}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setOrderError(null);
                setCheckoutOpen(true);
              }}
              className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm flex items-center gap-2 shadow-md transition active:scale-95"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Order Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Name & Confirm Order Bottom Sheet / Modal */}
      {checkoutOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/60 backdrop-blur-xs p-0 sm:p-4">
          <form
            onSubmit={handleConfirmOrder}
            className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-6 space-y-4 shadow-2xl border border-slate-200"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-lg font-black text-slate-950">Confirm Your Order</h2>
                <p className="text-xs text-slate-500">
                  {business.name} {tableNumber ? `· ${tableNumber}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCheckoutOpen(false)}
                className="p-2 rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Selected Items Summary */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-1.5 max-h-40 overflow-y-auto">
              {cartEntries.map((entry, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs text-slate-700">
                  <span>
                    <strong className="text-slate-950">{entry.qty}x</strong> {entry.name}
                  </span>
                  <span className="font-bold">₹{(entry.price * entry.qty).toLocaleString()}</span>
                </div>
              ))}
              <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-sm font-black text-slate-950">
                <span>Total (Pay at Table/Counter)</span>
                <span>₹{totalAmount.toLocaleString()}</span>
              </div>
            </div>

            {orderError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {orderError}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Enter Your Name *
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Table / Seat No.
                  </label>
                  <input
                    type="text"
                    value={tableNumber}
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder="Table 1"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Mobile (Optional)
                  </label>
                  <input
                    type="tel"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm shadow-md transition disabled:opacity-50"
            >
              {submitting ? 'Confirming Order...' : `Confirm Order · ₹${totalAmount.toLocaleString()}`}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
