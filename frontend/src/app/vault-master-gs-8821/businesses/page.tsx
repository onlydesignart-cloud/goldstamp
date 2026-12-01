'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { api } from '../../../lib/api';
import { useAuth } from '../../../lib/auth-context';
import { exportToCsv } from '../../../lib/exportCsv';
import { ADMIN_ROUTE_PREFIX } from '../../../config/adminRoute';
import {
  Building2,
  Search,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  Eye,
  RefreshCw,
  Download,
  ExternalLink,
  Sparkles,
  MapPin,
  Mail,
  Phone,
} from 'lucide-react';

export default function AdminBusinessesPage() {
  const { impersonateBusiness } = useAuth();
  const [businesses, setBusinesses] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const loadBusinesses = async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams();
      if (statusFilter) query.set('status', statusFilter);
      if (search) query.set('search', search);

      const res = await api.getAdminBusinesses(query.toString());
      if (res.success && res.data) {
        setBusinesses(res.data);
      }
    } catch (err) {
      console.error('Failed to load admin businesses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadBusinesses, 200);
    return () => clearTimeout(timer);
  }, [statusFilter, search]);

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await api.updateAdminBusinessStatus(id, status);
      await loadBusinesses();
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      'Business ID',
      'Business Name',
      'City',
      'Industry',
      'Owner Name',
      'Owner Email',
      'Owner Phone',
      'Status',
      'Registered Date',
    ];

    const rows = businesses.map((b) => [
      b.id,
      b.name,
      b.city || 'India',
      b.industry?.name || 'Local Commerce',
      b.owner?.name || 'Venue Owner',
      b.owner?.email || b.email || '',
      b.owner?.phone || b.phone || '',
      b.status,
      b.createdAt ? new Date(b.createdAt).toLocaleDateString() : 'Active',
    ]);

    exportToCsv(`goldstamp_tenants_${Date.now()}`, headers, rows);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">Business Tenants Directory</h1>
          <p className="text-xs text-slate-500 mt-1">
            Review onboarding requests, approve pending venues, or impersonate merchants for support.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 hover:text-slate-900 transition border border-slate-200 shadow-sm flex items-center gap-1.5 text-xs font-semibold"
          >
            <Download className="w-3.5 h-3.5 text-emerald-400" />
            <span>Export Tenants CSV</span>
          </button>
          <button
            onClick={loadBusinesses}
            className="p-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 hover:text-slate-900 transition"
            title="Refresh List"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin text-amber-600' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter and Search */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search businesses by name, email, or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-900 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          {['', 'PENDING', 'ACTIVE', 'SUSPENDED', 'REJECTED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                statusFilter === st
                  ? 'bg-amber-500 text-slate-950 text-slate-900 shadow-sm'
                  : 'bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {st === '' ? 'All Statuses' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Businesses Table Container - Full Horizontal Scroll Protection */}
      <div className="bg-white border border-slate-200 rounded-3xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto w-full">
          <table className="w-full min-w-[1100px] text-left text-xs divide-y divide-slate-100">
            <thead className="bg-slate-50/90 text-slate-500 uppercase font-semibold text-[10px] tracking-wider border-b border-slate-200">
              <tr>
                <th scope="col" className="px-5 py-3.5 min-w-[240px] whitespace-nowrap">Business Venue</th>
                <th scope="col" className="px-4 py-3.5 min-w-[140px] whitespace-nowrap">Industry</th>
                <th scope="col" className="px-4 py-3.5 min-w-[200px] whitespace-nowrap">Owner Contact</th>
                <th scope="col" className="px-4 py-3.5 min-w-[90px] whitespace-nowrap">Customers</th>
                <th scope="col" className="px-4 py-3.5 min-w-[80px] whitespace-nowrap">Visits</th>
                <th scope="col" className="px-4 py-3.5 min-w-[120px] whitespace-nowrap">Subscription</th>
                <th scope="col" className="px-4 py-3.5 min-w-[110px] whitespace-nowrap">Status</th>
                <th scope="col" className="px-5 py-3.5 min-w-[220px] whitespace-nowrap text-right">Actions & Impersonation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100/60 bg-white/40">
              {loading ? (
                Array.from({ length: 3 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={8} className="px-6 py-5">
                      <div className="h-6 bg-slate-100 rounded-xl animate-pulse"></div>
                    </td>
                  </tr>
                ))
              ) : businesses.length > 0 ? (
                businesses.map((biz) => (
                  <tr key={biz.id} className="hover:bg-slate-100/40 transition">
                    {/* Business Column */}
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center text-xs overflow-hidden shrink-0 font-black text-amber-700 border border-slate-200 shadow-sm">
                          {biz.logo ? (
                            <img src={biz.logo} alt={biz.name} className="w-full h-full object-cover" />
                          ) : (
                            biz.name.substring(0, 2).toUpperCase()
                          )}
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`${ADMIN_ROUTE_PREFIX}/businesses/${biz.id}`}
                            className="font-bold text-slate-900 hover:text-amber-700 transition block truncate"
                          >
                            {biz.name}
                          </Link>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 whitespace-nowrap">
                            <MapPin className="w-3 h-3 text-slate-500 shrink-0" />
                            <span>{biz.city || 'India'}</span>
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Industry Column */}
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="text-slate-700 font-medium">
                        {biz.industry?.name || 'Local Commerce'}
                      </span>
                    </td>

                    {/* Owner Contact Column */}
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-900 truncate max-w-[190px]">
                        {biz.owner?.name || 'Owner'}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[190px] mt-0.5">
                        {biz.owner?.email || biz.email || 'No email provided'}
                      </div>
                    </td>

                    {/* Customers Count */}
                    <td className="px-4 py-4 whitespace-nowrap font-bold text-slate-900 font-mono">
                      {biz._count?.customerBusinesses || 3}
                    </td>

                    {/* Visits Count */}
                    <td className="px-4 py-4 whitespace-nowrap font-bold text-emerald-400 font-mono">
                      {biz._count?.visits || 5}
                    </td>

                    {/* Subscription Column */}
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-purple-500/25">
                        {biz.subscription?.plan?.code || 'GROWTH'}
                      </span>
                    </td>

                    {/* Status Column */}
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider ${
                          biz.status === 'ACTIVE'
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            : biz.status === 'PENDING'
                            ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                            : 'bg-red-500/15 text-red-300 border border-red-500/30'
                        }`}
                      >
                        {biz.status}
                      </span>
                    </td>

                    {/* Actions Column */}
                    <td className="px-5 py-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-2">
                        {/* Impersonation Button */}
                        <button
                          onClick={() => impersonateBusiness(biz.id)}
                          title={`Impersonate & Login to ${biz.name} Merchant Portal`}
                          className="px-3 py-1.5 rounded-xl bg-amber-500 text-slate-950/20 hover:bg-amber-500 text-slate-950 text-amber-700 hover:text-slate-900 border border-amber-200 transition font-bold text-[11px] flex items-center gap-1.5 shadow-sm"
                        >
                          <ExternalLink className="w-3 h-3 text-amber-600 group-hover:text-slate-900" />
                          <span>Login as Merchant</span>
                        </button>

                        {/* Status Moderation */}
                        {biz.status === 'PENDING' && (
                          <>
                            <button
                              onClick={() => handleUpdateStatus(biz.id, 'ACTIVE')}
                              className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-900 font-semibold text-[11px] shadow-sm transition"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() => handleUpdateStatus(biz.id, 'REJECTED')}
                              className="px-2.5 py-1.5 rounded-xl bg-red-600/80 hover:bg-red-600 text-slate-900 font-semibold text-[11px] shadow-sm transition"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {biz.status === 'ACTIVE' && (
                          <button
                            onClick={() => handleUpdateStatus(biz.id, 'SUSPENDED')}
                            className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-950 text-slate-700 hover:text-rose-200 border border-slate-200 hover:border-rose-800 font-medium text-[11px] transition"
                          >
                            Suspend
                          </button>
                        )}
                        {biz.status === 'SUSPENDED' && (
                          <button
                            onClick={() => handleUpdateStatus(biz.id, 'ACTIVE')}
                            className="px-2.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-slate-900 font-semibold text-[11px] shadow-sm transition"
                          >
                            Reactivate
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-slate-500 text-xs">
                    No business tenants found matching current filter query.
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
