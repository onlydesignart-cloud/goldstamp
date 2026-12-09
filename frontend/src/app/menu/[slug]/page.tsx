'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { api } from '../../../lib/api';
import { getIndustryCatalogMeta } from '../../../lib/industryCatalog';
import { GoogleIcon, InstagramIcon, FacebookIcon, YouTubeIcon } from '../../../components/BrandIcons';
import {
  Plus,
  Minus,
  ShoppingBag,
  CheckCircle2,
  MapPin,
  ExternalLink,
  UtensilsCrossed,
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
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [tableNumber, setTableNumber] = useState(tableFromQr);

  const [submitting, setSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<any>(null);
  const [orderError, setOrderError] = useState<string | null>(null);

  useEffect(() => {
    if (tableFromQr) {
      setTableNumber(tableFromQr);
    }
  }, [tableFromQr]);

  useEffect(() => {
    // Pre-fill saved customer name/phone from previous table orders on this phone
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
        <div className="h-24 rounded-2xl bg-slate-200 animate-pulse" />
        <div className="h-40 rounded-2xl bg-slate-200 animate-pulse" />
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
  const categories = ['ALL', ...Array.from(new Set(items.map((i) => i.category || 'Popular')))];
  const visibleItems =
    selectedCategory === 'ALL'
      ? items
      : items.filter((i) => (i.category || 'Popular') === selectedCategory);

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

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cartEntries.length === 0) return;
    setSubmitting(true);
    setOrderError(null);
    try {
      if (typeof window !== 'undefined') {
        localStorage.setItem('gs_table_cust_name', customerName.trim());
        localStorage.setItem('gs_table_cust_phone', customerPhone.trim());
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
      } else {
        setOrderError(res.error?.message || 'Could not place order. Please try again.');
      }
    } catch (err: any) {
      setOrderError(err?.message || 'Failed to submit order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      {/* Clean Venue Header (No website login/navbar clutter) */}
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
              <h1 className="font-black text-slate-950 text-base truncate">{business.name}</h1>
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                {business.city && (
                  <span className="flex items-center gap-1 truncate">
                    <MapPin className="w-3 h-3 shrink-0" />
                    {business.city}
                  </span>
                )}
                <span>·</span>
                <span className="font-semibold text-amber-700">{meta.catalogTitle}</span>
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

      <main className="max-w-2xl mx-auto px-4 py-5 space-y-5">
        {/* Order Confirmed Banner */}
        {orderSuccess && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-emerald-950 space-y-1.5 shadow-xs">
            <div className="font-black text-sm flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <span>Order Sent to Counter!</span>
            </div>
            <p className="text-xs text-emerald-800">
              Hi <strong>{orderSuccess.customerName}</strong>, your order for{' '}
              <strong>{orderSuccess.locationNote || 'Counter'}</strong> (₹
              {Number(orderSuccess.totalAmount || 0).toLocaleString()}) has been received. Our staff will confirm it shortly!
            </p>
          </div>
        )}

        {/* Category Pills */}
        {items.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
                  selectedCategory === cat
                    ? 'bg-amber-500 text-slate-950 border-amber-500'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {cat === 'ALL' ? `All (${items.length})` : cat}
              </button>
            ))}
          </div>
        )}

        {/* Menu / Service Items */}
        {items.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
            <UtensilsCrossed className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-800">{meta.emptyNote}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleItems.map((item) => {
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
                      <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">
                        {item.category}
                      </span>
                      <h2 className="font-bold text-slate-950 text-sm truncate">{item.name}</h2>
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
        )}

        {/* Order Form (shown as soon as customer picks 1+ item) */}
        {cartEntries.length > 0 && (
          <form
            onSubmit={handlePlaceOrder}
            className="bg-white border-2 border-amber-400 rounded-2xl p-5 space-y-4 shadow-md"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 font-black text-slate-950 text-sm">
                <ShoppingBag className="w-4 h-4 text-amber-600" />
                <span>
                  Your Order ({totalCount} item{totalCount === 1 ? '' : 's'})
                </span>
              </div>
              <span className="text-base font-black text-slate-950">
                ₹{totalAmount.toLocaleString()}
              </span>
            </div>

            {orderError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
                {orderError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Your Name *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">Mobile Number *</label>
                <input
                  type="tel"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="10-digit mobile"
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-700 mb-1">{meta.locationLabel}</label>
                <input
                  type="text"
                  value={tableNumber}
                  onChange={(e) => setTableNumber(e.target.value)}
                  placeholder={meta.locationPlaceholder}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-sm shadow-sm transition disabled:opacity-50"
            >
              {submitting
                ? 'Sending Order...'
                : `${meta.actionLabel} · ₹${totalAmount.toLocaleString()}`}
            </button>
          </form>
        )}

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
