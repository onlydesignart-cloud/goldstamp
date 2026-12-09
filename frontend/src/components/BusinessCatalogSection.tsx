'use client';

import React, { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { getIndustryCatalogMeta } from '../lib/industryCatalog';

interface Props {
  business: any;
  user?: any;
}

export default function BusinessCatalogSection({ business }: Props) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  const meta = getIndustryCatalogMeta(business);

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

  return (
    <section className="bg-white border border-slate-200/90 rounded-3xl p-5 sm:p-7 space-y-5 shadow-sm">
      <div>
        <span className="text-[10px] font-black uppercase tracking-wider text-amber-900 bg-amber-50 border border-amber-300 px-2.5 py-0.5 rounded-full">
          {meta.catalogTitle}
        </span>
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-950 tracking-tight mt-1.5">
          {meta.catalogTitle}
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Explore available items, rates, and highlights at {business.name}.
        </p>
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

      {/* View-Only Items Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {visibleItems.map((item) => (
          <div
            key={item.id}
            className="p-4 rounded-2xl border border-slate-200 bg-white flex items-center justify-between gap-3"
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
}
