'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '../../../lib/api';
import { exportToCsv } from '../../../lib/exportCsv';
import { ADMIN_ROUTE_PREFIX } from '../../../config/adminRoute';
import { Users, Search, Download, Store } from 'lucide-react';

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [roleFilter, setRoleFilter] = useState('CUSTOMER');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams();
      if (roleFilter) query.set('role', roleFilter);
      if (search) query.set('search', search);

      const res = await api.getAdminUsers(query.toString());
      if (res.success && res.data) {
        setUsers(res.data);
      }
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadUsers, 200);
    return () => clearTimeout(timer);
  }, [roleFilter, search]);

  const handleToggleStatus = async (userId: string, currentStatus: string) => {
    const nextStatus = currentStatus === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    try {
      await api.updateAdminUserStatus(userId, nextStatus);
      await loadUsers();
    } catch (err) {
      console.error('Failed to toggle user status:', err);
    }
  };

  const handleExportUsersCsv = () => {
    if (!users || users.length === 0) return;
    const headers = ['Full Name', 'Email Address', 'Mobile / WhatsApp', 'Enrolled Venues', 'Role', 'Status', 'Joined Date'];
    const rows = users.map((u) => [
      u.name || 'User',
      u.email || '',
      u.phone || '',
      (u.customerBusinesses || []).map((cb: any) => cb.business?.name).filter(Boolean).join(' | ') || 'None',
      u.role || 'CUSTOMER',
      u.status || 'ACTIVE',
      u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '',
    ]);
    exportToCsv(`goldstamp_${roleFilter.toLowerCase() || 'all'}_${new Date().toISOString().split('T')[0]}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            App Customers &amp; Users
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            All customers registered via the app, their contact details, and which venues they joined.
          </p>
        </div>

        <button
          onClick={handleExportUsersCsv}
          disabled={users.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs shadow-xs transition shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>Export CSV ({users.length})</span>
        </button>
      </div>

      {/* Search & Role Tabs */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, or mobile number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {[
            { val: 'CUSTOMER', label: 'App Customers' },
            { val: 'BUSINESS_OWNER', label: 'Merchants' },
            { val: '', label: 'All Accounts' },
          ].map((tab) => (
            <button
              key={tab.val}
              onClick={() => setRoleFilter(tab.val)}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition border ${
                roleFilter === tab.val
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-2xs font-bold'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-amber-50'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold text-[10px] border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5">Customer Name</th>
                <th className="px-5 py-3.5">Email &amp; Mobile</th>
                <th className="px-5 py-3.5">Enrolled Venues</th>
                <th className="px-5 py-3.5">Account Type</th>
                <th className="px-5 py-3.5">Status</th>
                <th className="px-5 py-3.5">Joined</th>
                <th className="px-5 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={7} className="px-5 py-4 text-center text-slate-400">
                      Loading users...
                    </td>
                  </tr>
                ))
              ) : users.length > 0 ? (
                users.map((u) => {
                  const enrolledVenues = u.customerBusinesses || [];
                  return (
                    <tr key={u.id} className="hover:bg-amber-50/30 transition">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 border border-amber-200 flex items-center justify-center font-bold text-xs shrink-0">
                            {(u.name || 'U').charAt(0).toUpperCase()}
                          </div>
                          <span className="font-bold text-slate-900">{u.name || 'Customer'}</span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5">
                        <div className="text-slate-800 font-medium">{u.email || '—'}</div>
                        <div className="text-[11px] font-mono text-slate-500">{u.phone || 'No phone'}</div>
                      </td>

                      <td className="px-5 py-3.5">
                        {enrolledVenues.length > 0 ? (
                          <div className="flex flex-wrap gap-1.5">
                            {enrolledVenues.map((cb: any) => (
                              <Link
                                key={cb.id}
                                href={`${ADMIN_ROUTE_PREFIX}/businesses/${cb.businessId}`}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 text-amber-900 border border-amber-200 text-[11px] font-semibold hover:bg-amber-100 transition"
                              >
                                <Store className="w-3 h-3 text-amber-600" />
                                <span>{cb.business?.name || 'Venue'}</span>
                                <span className="text-amber-600 font-mono">({cb.totalStamps || 0})</span>
                              </Link>
                            ))}
                          </div>
                        ) : (
                          <span className="text-slate-400 text-[11px]">Not enrolled yet</span>
                        )}
                      </td>

                      <td className="px-5 py-3.5">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                          {u.role === 'CUSTOMER'
                            ? 'Customer'
                            : u.role === 'BUSINESS_OWNER'
                            ? 'Merchant'
                            : u.role}
                        </span>
                      </td>

                      <td className="px-5 py-3.5">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            u.status === 'ACTIVE'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {u.status || 'ACTIVE'}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-slate-500">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        {u.role !== 'SUPER_ADMIN' && (
                          <button
                            onClick={() => handleToggleStatus(u.id, u.status || 'ACTIVE')}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition ${
                              u.status === 'ACTIVE'
                                ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                            }`}
                          >
                            {u.status === 'ACTIVE' ? 'Suspend' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                    No customers or users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
