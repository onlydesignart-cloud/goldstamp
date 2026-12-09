'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../lib/auth-context';
import { api } from '../../../lib/api';
import {
  ShoppingBag,
  RefreshCw,
  CheckCircle2,
  Clock,
  Phone,
  Sparkles,
  Stamp,
  XCircle,
  Pencil,
  Plus,
  Minus,
  Save,
} from 'lucide-react';

export default function ClientOrdersPage() {
  const { business } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [catalogItems, setCatalogItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'PREPARING' | 'COMPLETED'>('ALL');
  const [toast, setToast] = useState<string | null>(null);

  // Waiter inline edit state
  const [editingOrderId, setEditingOrderId] = useState<string | null>(null);
  const [draftItems, setDraftItems] = useState<{ itemId: string; name: string; price: number; qty: number }[]>([]);
  const [addItemId, setAddItemId] = useState<string>('');

  let targetBizId = business?.id;
  if (!targetBizId && typeof window !== 'undefined') {
    try {
      const stored = localStorage.getItem('goldstamp_merchant_business');
      if (stored) targetBizId = JSON.parse(stored).id;
    } catch {}
  }

  const loadOrders = async () => {
    if (!targetBizId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [res, catRes] = await Promise.all([
        api.getBusinessOrders(targetBizId),
        api.getBusinessCatalog(targetBizId),
      ]);
      if (res.success && Array.isArray(res.data)) {
        setOrders(res.data);
      }
      if (catRes.success && Array.isArray(catRes.data)) {
        setCatalogItems(catRes.data.filter((i: any) => i.available !== false));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [targetBizId]);

  const handleUpdateStatus = async (
    order: any,
    status: 'PREPARING' | 'COMPLETED' | 'CANCELLED',
    awardStamp: boolean = false
  ) => {
    if (!targetBizId) return;
    setBusyOrderId(order.id);
    setToast(null);
    try {
      const res = await api.updateBusinessOrderStatus(targetBizId, order, status, awardStamp);
      if (res.success) {
        setToast(res.message || `Order marked as ${status}.`);
        await loadOrders();
      }
    } finally {
      setBusyOrderId(null);
    }
  };

  const startEditOrder = (order: any) => {
    setEditingOrderId(order.id);
    setDraftItems((order.items || []).map((it: any) => ({ ...it })));
    setAddItemId(catalogItems[0]?.id || '');
  };

  const updateDraftQty = (idx: number, delta: number) => {
    setDraftItems((prev) =>
      prev
        .map((it, i) => (i === idx ? { ...it, qty: it.qty + delta } : it))
        .filter((it) => it.qty > 0)
    );
  };

  const handleAddCatalogItemToDraft = () => {
    if (!addItemId) return;
    const found = catalogItems.find((c) => c.id === addItemId);
    if (!found) return;
    setDraftItems((prev) => {
      const idx = prev.findIndex((it) => it.itemId === found.id || it.name === found.name);
      if (idx >= 0) {
        return prev.map((it, i) => (i === idx ? { ...it, qty: it.qty + 1 } : it));
      }
      return [...prev, { itemId: found.id, name: found.name, price: Number(found.price || 0), qty: 1 }];
    });
  };

  const handleSaveOrderEdits = async (order: any) => {
    if (!targetBizId || draftItems.length === 0) return;
    setBusyOrderId(order.id);
    setToast(null);
    try {
      const res = await api.updateBusinessOrderItems(targetBizId, order.id, draftItems, order.locationNote);
      if (res.success) {
        setEditingOrderId(null);
        setToast('Order updated by waiter/staff.');
        await loadOrders();
      }
    } finally {
      setBusyOrderId(null);
    }
  };

  const filtered = orders.filter((o) =>
    statusFilter === 'ALL' ? true : o.status === statusFilter
  );

  const pendingCount = orders.filter((o) => o.status === 'PENDING' || o.status === 'PREPARING').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-amber-600" />
              Live Customer Orders &amp; Requests
            </h1>
            {pendingCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-xs font-bold">
                {pendingCount} Open
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Orders placed from your QR Menu/Catalog appear here. Complete an order to auto-credit +1 stamp &amp; save customer history.
          </p>
        </div>

        <button
          onClick={loadOrders}
          className="px-3.5 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center gap-1.5 self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {toast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(['ALL', 'PENDING', 'PREPARING', 'COMPLETED'] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setStatusFilter(tab)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition ${
              statusFilter === tab
                ? 'bg-amber-500 text-slate-950 border-amber-500'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab === 'ALL' ? `All (${orders.length})` : tab}
          </button>
        ))}
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="p-8 text-center text-xs text-slate-500 bg-white border border-slate-200 rounded-2xl">
          Loading orders...
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-10 text-center text-xs text-slate-500 bg-white border border-slate-200 rounded-2xl">
          No orders in this view yet. Customers can place orders right from your business QR page!
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((order) => {
            const isBusy = busyOrderId === order.id;
            return (
              <div
                key={order.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-4"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm">{order.customerName}</span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-600 font-mono">
                        <Phone className="w-3 h-3 text-slate-400" />
                        {order.customerPhone}
                      </span>
                      {order.locationNote && (
                        <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
                          {order.locationNote}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(order.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${
                        order.status === 'COMPLETED'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : order.status === 'PREPARING'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : order.status === 'CANCELLED'
                          ? 'bg-rose-50 text-rose-700 border-rose-200'
                          : 'bg-amber-50 text-amber-700 border-amber-200'
                      }`}
                    >
                      {order.status}
                    </span>
                    {order.stampAwarded && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                        <Sparkles className="w-3 h-3" />
                        Stamp Given
                      </span>
                    )}
                  </div>
                </div>

                {/* Items (or Waiter Edit Mode) */}
                {editingOrderId === order.id ? (
                  <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-3">
                    <div className="text-xs font-bold text-amber-900">Waiter Order Modification</div>
                    <div className="space-y-2">
                      {draftItems.map((it, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-2 text-xs bg-white px-3 py-2 rounded-lg border border-amber-200">
                          <span className="font-semibold text-slate-900 truncate">{it.name}</span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateDraftQty(idx, -1)}
                              className="p-1 rounded bg-slate-100 hover:bg-slate-200"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="font-black w-5 text-center">{it.qty}</span>
                            <button
                              type="button"
                              onClick={() => updateDraftQty(idx, 1)}
                              className="p-1 rounded bg-slate-100 hover:bg-slate-200"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            <span className="font-bold text-slate-700 w-14 text-right">
                              ₹{(it.price * it.qty).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    {catalogItems.length > 0 && (
                      <div className="flex items-center gap-2">
                        <select
                          value={addItemId}
                          onChange={(e) => setAddItemId(e.target.value)}
                          className="flex-1 px-2.5 py-2 rounded-lg border border-amber-200 bg-white text-xs text-slate-800"
                        >
                          {catalogItems.map((ci) => (
                            <option key={ci.id} value={ci.id}>
                              {ci.name} (₹{ci.price})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={handleAddCatalogItemToDraft}
                          className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Item
                        </button>
                      </div>
                    )}

                    <div className="flex items-center justify-between pt-2 border-t border-amber-200">
                      <span className="text-xs font-black text-slate-900">
                        New Total: ₹{draftItems.reduce((s, it) => s + it.price * it.qty, 0).toLocaleString()}
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingOrderId(null)}
                          className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          disabled={isBusy || draftItems.length === 0}
                          onClick={() => handleSaveOrderEdits(order)}
                          className="px-3.5 py-1.5 rounded-lg bg-slate-950 text-amber-400 text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                        >
                          <Save className="w-3.5 h-3.5" />
                          Save Changes
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {(order.items || []).map((it: any, i: number) => (
                      <div key={i} className="flex items-center justify-between text-xs text-slate-700">
                        <span>
                          <strong className="text-slate-900">{it.qty}x</strong> {it.name}
                        </span>
                        <span className="font-semibold">₹{(it.price * it.qty).toLocaleString()}</span>
                      </div>
                    ))}
                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-sm font-black text-slate-900">
                      <span>Total (Pay at Counter)</span>
                      <span>₹{Number(order.totalAmount || 0).toLocaleString()}</span>
                    </div>
                  </div>
                )}

                {/* Actions */}
                {order.status !== 'COMPLETED' && order.status !== 'CANCELLED' && (
                  <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                    {editingOrderId !== order.id && (
                      <button
                        disabled={isBusy}
                        onClick={() => startEditOrder(order)}
                        className="px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-xs font-bold text-amber-900 flex items-center gap-1 disabled:opacity-50"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit / Add Items
                      </button>
                    )}
                    {order.status === 'PENDING' && (
                      <button
                        disabled={isBusy}
                        onClick={() => handleUpdateStatus(order, 'PREPARING', false)}
                        className="px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 disabled:opacity-50"
                      >
                        Mark Preparing
                      </button>
                    )}
                    <button
                      disabled={isBusy}
                      onClick={() =>
                        handleUpdateStatus(
                          order,
                          'COMPLETED',
                          Boolean(order.userId || order.customerEmail)
                        )
                      }
                      className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Stamp className="w-3.5 h-3.5" />
                      {isBusy ? 'Updating...' : 'Complete Order'}
                    </button>
                    <button
                      disabled={isBusy}
                      onClick={() => handleUpdateStatus(order, 'CANCELLED', false)}
                      className="px-3 py-2 rounded-xl border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-semibold flex items-center gap-1 disabled:opacity-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
