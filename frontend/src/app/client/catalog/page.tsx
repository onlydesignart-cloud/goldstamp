'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../lib/auth-context';
import { api } from '../../../lib/api';
import { getIndustryCatalogMeta } from '../../../lib/industryCatalog';
import { ImageUploader } from '../../../components/ImageUploader';
import { Plus, Trash2, CheckCircle2, BookOpen, Tag, Eye, EyeOff } from 'lucide-react';

export default function ClientCatalogPage() {
  const { business } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const meta = getIndustryCatalogMeta(business);

  const [name, setName] = useState('');
  const [category, setCategory] = useState(meta.defaultCategories[0] || 'Popular');
  const [price, setPrice] = useState('');
  const [description, setDescription] = useState('');
  const [badge, setBadge] = useState('');
  const [image, setImage] = useState('');

  let targetBizId = business?.id;
  if (!targetBizId && typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('goldstamp_merchant_business');
      if (stored) targetBizId = JSON.parse(stored).id;
    } catch {}
  }

  const loadCatalog = async () => {
    if (!targetBizId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const res = await api.getBusinessCatalog(targetBizId);
      if (res.success && Array.isArray(res.data)) {
        setItems(res.data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCatalog();
  }, [targetBizId]);

  useEffect(() => {
    setCategory(meta.defaultCategories[0] || 'Popular');
  }, [meta.slug]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetBizId || !name.trim()) return;
    setSaving(true);
    setNotice(null);
    try {
      const res = await api.saveCatalogItem({
        businessId: targetBizId,
        name: name.trim(),
        category: category.trim() || 'Popular',
        price: Number(price || 0),
        description: description.trim(),
        image: image.trim(),
        badge: badge.trim(),
        available: true,
      });
      if (res.success) {
        setName('');
        setPrice('');
        setDescription('');
        setBadge('');
        setImage('');
        setNotice(`Added "${res.data?.name}" to your ${meta.catalogTitle}.`);
        await loadCatalog();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailable = async (item: any) => {
    if (!targetBizId) return;
    await api.saveCatalogItem({
      ...item,
      businessId: targetBizId,
      available: !item.available,
    });
    await loadCatalog();
  };

  const handleDelete = async (id: string) => {
    if (!targetBizId) return;
    await api.deleteCatalogItem(targetBizId, id);
    await loadCatalog();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
            1-QR Customer Catalog
          </span>
          <h1 className="text-2xl font-bold text-slate-900 mt-1.5 flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-amber-600" />
            {meta.catalogTitle}
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Customers scanning your QR see these items according to your industry ({(business as any)?.industry?.name || 'Business'}) and can send orders/requests directly.
          </p>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Add Item Form */}
      <form
        onSubmit={handleAddItem}
        className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
      >
        <h2 className="text-sm font-bold text-slate-900">Add New Item / Service</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Item / Service Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={meta.sampleItemPlaceholder}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Category</label>
            <input
              type="text"
              list="industry-categories"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
            <datalist id="industry-categories">
              {meta.defaultCategories.map((cat) => (
                <option key={cat} value={cat} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Price (₹)</label>
            <input
              type="number"
              min={0}
              required
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="199"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Short Note (Optional)</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="250ml / 45 mins / Includes gear"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Highlight Tag (Optional)</label>
            <input
              type="text"
              list="badge-suggestions"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder="e.g. Bestseller, Chef's Special"
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
            <datalist id="badge-suggestions">
              <option value="Bestseller" />
              <option value="Must Try" />
              <option value="Chef's Special" />
              <option value="New" />
              <option value="Most Popular" />
            </datalist>
          </div>
        </div>

        <div className="max-w-xs">
          <ImageUploader
            label="Item Image (Optional · Cloudinary)"
            value={image}
            onChange={setImage}
            folder="businesses"
            aspectRatio="square"
            hint="Square photo of dish, service, or court."
          />
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition disabled:opacity-50"
          >
            <Plus className="w-4 h-4" />
            {saving ? 'Adding...' : 'Add to Catalog'}
          </button>
        </div>
      </form>

      {/* Catalog List */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Active {meta.catalogTitle} ({items.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs text-slate-500">Loading items...</div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-xs text-slate-500">
            No items added yet. Add your first item above so customers see it when they scan your QR code!
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {Array.from(new Set(items.map((i) => i.category || 'Popular'))).map((catName) => {
              const catItems = items.filter((i) => (i.category || 'Popular') === catName);
              return (
                <div key={catName} className="bg-white">
                  <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                    <span className="text-xs font-black text-amber-800 uppercase tracking-wider flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5" />
                      {catName}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {catItems.length} item{catItems.length === 1 ? '' : 's'}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {catItems.map((item) => (
                      <div
                        key={item.id}
                        className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50"
                      >
                        <div className="flex items-center gap-3">
                          {item.image && (
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                            />
                          )}
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-slate-900 text-sm">{item.name}</span>
                              {item.badge && (
                                <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-black uppercase tracking-wider">
                                  ★ {item.badge}
                                </span>
                              )}
                              {!item.available && (
                                <span className="px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                                  Out of Stock
                                </span>
                              )}
                            </div>
                            {item.description && (
                              <p className="text-xs text-slate-500">{item.description}</p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 self-end sm:self-center">
                          <span className="text-sm font-black text-slate-900">₹{Number(item.price || 0).toLocaleString()}</span>
                          <button
                            onClick={() => handleToggleAvailable(item)}
                            className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 flex items-center gap-1"
                          >
                            {item.available ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5 text-slate-400" />}
                            {item.available ? 'Available' : 'Hidden'}
                          </button>
                          <button
                            onClick={() => handleDelete(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
