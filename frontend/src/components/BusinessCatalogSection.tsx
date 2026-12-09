'use client';

import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { api } from '../lib/api';
import { getIndustryCatalogMeta } from '../lib/industryCatalog';
import { ShoppingBag, Plus, Minus, CheckCircle2, Sparkles } from 'lucide-react';

interface Props {
  business: any;
  user?: any;
}

export default function BusinessCatalogSection({ business, user }: Props) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [cart, setCart] = useState<Record<string, number>>({});

  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerPhone, setCustomerPhone] = useState(user?.phone || '');
  const [locationNote, setLocationNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [orderSuccess, setOrderSuccess] = useState<any>(null);
  const [orderError, setOrderError] = useState<string | null>(null);

  const meta = getIndustryCatalogMeta(business);

  useEffect(() => {
    if (user?.name && !customerName) setCustomerName(user.name);
    if (user?.phone && !customerPhone) setCustomerPhone(user.phone);
  }, [user]);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!business?.id) return;
      setLoading(true);
      try {
        const res = await api.getBusinessCatalog(business.id);
        if (active && res.success && Array.isArray(res.data)) {
          setItems(res.data.filter((i: any) => i.available !== false));
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [business?.id]);

  if (loading || items.length === 0) {
    return null;
  }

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
      const res = await api.createBusinessOrder({
        businessId: business.id,
        userId: user?.id || null,
        customerName,
        customerEmail: user?.email,
        customerPhone,
        locationNote,
        items: cartEntries,
      });
      if (res.success && res.data) {
        setOrderSuccess(res.data);
        setCart({});
        setLocationNote('');
        try {
          confetti({
            particleCount: 80,
            spread: 70,
            origin: { y: 0.6 },
          });
        } catch {}
      } else {
        setOrderError(res.error?.message || 'Could not submit request.');
      }
    } catch (err: any) {
      setOrderError(err?.message || 'Failed to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 space-y-5 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 bg-amber-50 border border-amber-300 px-2.5 py-0.5 rounded-full">
            1-QR {meta.catalogTitle}
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight mt-1.5">
            {meta.catalogTitle}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">{meta.catalogSubtitle}</p>
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              selectedCategory === cat
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {cat === 'ALL' ? `All (${items.length})` : cat}
          </button>
        ))}
      </div>

      {/* Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {visibleItems.map((item) => {
          const qty = cart[item.id] || 0;
          return (
            <div
              key={item.id}
              className={`p-4 rounded-2xl border transition flex items-center justify-between gap-3 ${
                qty > 0 ? 'border-amber-400 bg-amber-50/40' : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                {item.image && (
                  <img
                    src={item.image}
                    alt={item.name}
                    className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider">
                      {item.category}
                    </span>
                    {item.badge && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 border border-amber-300 text-[9px] font-black uppercase">
                        ★ {item.badge}
                      </span>
                    )}
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm truncate">{item.name}</h3>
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
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs flex items-center gap-1 transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add
                  </button>
                ) : (
                  <div className="inline-flex items-center gap-2 bg-white border border-amber-300 rounded-xl px-2 py-1">
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, -1)}
                      className="p-1 text-slate-700 hover:text-amber-700"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="text-xs font-black text-slate-900 min-w-[16px] text-center">{qty}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.id, 1)}
                      className="p-1 text-slate-700 hover:text-amber-700"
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

      {/* Order Confirmation Banner */}
      {orderSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs space-y-1">
          <div className="font-bold flex items-center gap-1.5 text-sm">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Request Sent to {business.name}!
          </div>
          <p className="text-emerald-800">
            Total: <strong>₹{Number(orderSuccess.totalAmount || 0).toLocaleString()}</strong> (Pay at Counter). Once completed by staff, your <strong>+1 Digital Stamp</strong> will be credited automatically!
          </p>
        </div>
      )}

      {/* Checkout / Request Form when items selected */}
      {cartEntries.length > 0 && (
        <form
          onSubmit={handlePlaceOrder}
          className="p-5 rounded-2xl bg-amber-50/70 border border-amber-300 space-y-4"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
              <ShoppingBag className="w-4 h-4 text-amber-700" />
              <span>
                {totalCount} item{totalCount === 1 ? '' : 's'} selected
              </span>
            </div>
            <span className="text-base font-black text-slate-950">
              ₹{totalAmount.toLocaleString()}
            </span>
          </div>

          {orderError && (
            <div className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 font-medium">
              {orderError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Your Name</label>
              <input
                type="text"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Full Name"
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">Mobile Number</label>
              <input
                type="tel"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">{meta.locationLabel}</label>
              <input
                type="text"
                value={locationNote}
                onChange={(e) => setLocationNote(e.target.value)}
                placeholder={meta.locationPlaceholder}
                className="w-full px-3 py-2 rounded-xl border border-amber-200 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
            <span className="text-[11px] text-amber-900 flex items-center gap-1 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-amber-700" />
              Pay at counter · Earn +1 Stamp upon completion
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-xl bg-slate-950 hover:bg-slate-900 text-amber-400 font-bold text-xs transition disabled:opacity-50"
            >
              {submitting ? 'Sending...' : `${meta.actionLabel} · ₹${totalAmount.toLocaleString()}`}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
