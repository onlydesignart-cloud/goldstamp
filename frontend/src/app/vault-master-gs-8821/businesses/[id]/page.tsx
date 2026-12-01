'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '../../../../lib/api';
import { exportToCsv } from '../../../../lib/exportCsv';
import { ADMIN_ROUTE_PREFIX } from '../../../../config/adminRoute';
import {
  ArrowLeft,
  Gift,
  Users,
  Download,
  Phone,
  Mail,
  MapPin,
  Stamp,
  Check,
  Search,
} from 'lucide-react';

export default function AdminBusinessDetailPage() {
  const params = useParams();
  const id = params.id as string;
  const [business, setBusiness] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    async function load() {
      if (!id) return;
      try {
        const res = await api.getAdminBusinessDetail(id);
        if (res.success && res.data) {
          setBusiness(res.data);
        }
      } catch (err) {
        console.error('Failed to load business details:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) {
    return <div className="p-8 text-xs text-slate-500">Loading business details...</div>;
  }

  if (!business) {
    return <div className="p-8 text-xs text-slate-500">Business not found.</div>;
  }

  const primaryCampaign = business.campaigns?.[0];
  const targetStamps = Number(primaryCampaign?.rules?.[0]?.conditionValue || 5);
  const rewardTitle =
    primaryCampaign?.rewards?.[0]?.title ||
    primaryCampaign?.rules?.[0]?.rewardValue ||
    'Not Set';

  const enrolledList: any[] = business.customerBusinesses || [];
  const filteredEnrolled = enrolledList.filter((cb: any) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      cb.user?.name?.toLowerCase().includes(q) ||
      cb.user?.email?.toLowerCase().includes(q) ||
      cb.user?.phone?.includes(q)
    );
  });

  const handleExportEnrolled = () => {
    if (enrolledList.length === 0) return;
    const headers = ['Customer Name', 'Email', 'Mobile Number', 'Stamps', 'Target Stamps', 'Total Visits', 'Enrolled Date'];
    const rows = enrolledList.map((cb: any) => [
      cb.user?.name || 'Customer',
      cb.user?.email || '',
      cb.user?.phone || '',
      cb.totalStamps || 0,
      targetStamps,
      cb.totalVisits || 0,
      cb.joinedAt ? new Date(cb.joinedAt).toLocaleDateString() : '',
    ]);
    exportToCsv(`${business.slug || 'business'}_enrolled_customers`, headers, rows);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <Link
        href={`${ADMIN_ROUTE_PREFIX}/businesses`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 transition"
      >
        <ArrowLeft className="w-3.5 h-3.5" /> Back to Businesses
      </Link>

      {/* Business Overview Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 border border-amber-200 overflow-hidden flex items-center justify-center font-bold text-lg shrink-0">
              {business.logo ? (
                <img src={business.logo} alt={business.name} className="w-full h-full object-cover" />
              ) : (
                business.name.substring(0, 2).toUpperCase()
              )}
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">{business.name}</h1>
              <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2 mt-1">
                <span>{business.industry?.name || 'Local Business'}</span>
                {business.city && (
                  <>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {business.city}
                    </span>
                  </>
                )}
                <span>•</span>
                <span>Owner: <strong className="text-slate-700">{business.owner?.name || 'Owner'}</strong></span>
              </div>
              <div className="text-[11px] text-slate-400 flex flex-wrap items-center gap-3 mt-1">
                {(business.owner?.email || business.email) && (
                  <span className="inline-flex items-center gap-1">
                    <Mail className="w-3 h-3" /> {business.owner?.email || business.email}
                  </span>
                )}
                {(business.owner?.phone || business.phone) && (
                  <span className="inline-flex items-center gap-1 font-mono">
                    <Phone className="w-3 h-3" /> {business.owner?.phone || business.phone}
                  </span>
                )}
              </div>
            </div>
          </div>

          <span
            className={`text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider self-start sm:self-center ${
              business.status === 'ACTIVE'
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                : 'bg-amber-50 text-amber-800 border border-amber-200'
            }`}
          >
            {business.status}
          </span>
        </div>

        {/* 3 Key Stats + Active Reward Offer */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100">
          <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200/70">
            <div className="text-xs font-semibold text-amber-800 flex items-center gap-1.5">
              <Gift className="w-3.5 h-3.5" /> Active Offer ({targetStamps} Stamps)
            </div>
            <div className="text-sm font-bold text-slate-900 mt-1">{rewardTitle}</div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5" /> Enrolled Customers
            </div>
            <div className="text-xl font-bold text-slate-900 mt-1">{enrolledList.length}</div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
              <Stamp className="w-3.5 h-3.5" /> Total Visits Logged
            </div>
            <div className="text-xl font-bold text-slate-900 mt-1">{business.visits?.length || 0}</div>
          </div>
        </div>
      </div>

      {/* Enrolled Customers Table */}
      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Enrolled Customers ({enrolledList.length})
            </h2>
            <p className="text-xs text-slate-500">
              All customers enrolled in {business.name} with their contact details &amp; stamps
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search name, email, mobile..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:border-amber-500 focus:outline-none"
              />
            </div>

            <button
              onClick={handleExportEnrolled}
              disabled={enrolledList.length === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[750px] text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-100">
              <tr>
                <th className="px-5 py-3">Customer Name</th>
                <th className="px-5 py-3">Email</th>
                <th className="px-5 py-3">Mobile Number</th>
                <th className="px-5 py-3">Stamps Progress</th>
                <th className="px-5 py-3 text-center">Total Visits</th>
                <th className="px-5 py-3 text-right">Enrolled Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredEnrolled.length > 0 ? (
                filteredEnrolled.map((cb: any) => {
                  const stamps = Number(cb.totalStamps) || 0;
                  const cycleStamps = stamps % targetStamps;
                  return (
                    <tr key={cb.id} className="hover:bg-amber-50/30 transition">
                      <td className="px-5 py-3.5 font-bold text-slate-900">
                        {cb.user?.name || 'Customer'}
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{cb.user?.email || '—'}</td>
                      <td className="px-5 py-3.5 font-mono text-slate-700">{cb.user?.phone || '—'}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-1">
                          {Array.from({ length: Math.min(targetStamps, 8) }).map((_, idx) => {
                            const filled = idx < cycleStamps;
                            return (
                              <span
                                key={idx}
                                className={`w-5 h-5 rounded-md flex items-center justify-center text-[9px] font-bold border ${
                                  filled
                                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                                    : 'bg-slate-50 text-slate-400 border-slate-200'
                                }`}
                              >
                                {filled ? <Check className="w-3 h-3 stroke-[3]" /> : idx + 1}
                              </span>
                            );
                          })}
                          <span className="ml-1.5 font-bold text-slate-700">
                            {stamps} total
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-center font-bold text-slate-800">
                        {cb.totalVisits || 0}
                      </td>
                      <td className="px-5 py-3.5 text-right text-slate-500">
                        {cb.joinedAt ? new Date(cb.joinedAt).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-slate-400">
                    No customers enrolled in this business yet.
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
