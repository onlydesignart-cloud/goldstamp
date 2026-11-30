'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '../../../lib/auth-context';
import { api } from '../../../lib/api';
import {
  Users,
  Footprints,
  Calendar,
  Stamp,
  Coins,
  Gift,
  CheckCircle2,
  Megaphone,
  QrCode,
  ArrowRight,
  TrendingUp,
  Flame,
  Award,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function ClientDashboardPage() {
  const { business } = useAuth();

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | 'all'>('7d');

  const loadMetrics = async () => {
    if (!business?.id) {
      setLoading(false);
      return;
    }
    try {
      setIsRefreshing(true);
      const res = await api.getBusinessAnalytics(business.id);
      if (res.success && res.data) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Failed to load business analytics:', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, [business?.id]);

  const summary = data?.summary || {
    totalCustomers: 0,
    todayVisits: 0,
    monthlyVisits: 0,
    totalStamps: 0,
    pointsIssued: 0,
    rewardsUnlocked: 0,
    rewardsRedeemed: 0,
    activeCampaigns: 0,
    retentionRate: 0,
    repeatCustomers: 0,
    avgVisitsPerMember: '0.0',
  };

  const visitsData = data?.visitsOverTime || data?.chartData || [];
  const hourlyData = data?.hourlyDistribution || [];
  const campaigns = data?.campaignBreakdown || [];

  const redemptionRate =
    summary.rewardsUnlocked > 0
      ? Math.round((summary.rewardsRedeemed / summary.rewardsUnlocked) * 100)
      : summary.rewardsRedeemed > 0
      ? 100
      : 0;

  const estimatedRevenue = (summary.todayVisits || 0) * 450;

  const cards = [
    { title: 'Total Customers', value: summary.totalCustomers, icon: Users, sub: 'Registered customers', highlight: false },
    { title: "Today's Visits", value: summary.todayVisits, icon: Footprints, sub: 'Check-ins logged', highlight: true },
    { title: 'Monthly Visits', value: summary.monthlyVisits, icon: Calendar, sub: 'Past 30 days', highlight: false },
    { title: 'Stamps Issued', value: summary.totalStamps, icon: Stamp, sub: 'Active balance', highlight: true },
    { title: 'Points Issued', value: summary.pointsIssued, icon: Coins, sub: 'Calculated score', highlight: false },
    { title: 'Rewards Unlocked', value: summary.rewardsUnlocked, icon: Gift, sub: 'Milestones hit', highlight: true },
    { title: 'Rewards Redeemed', value: summary.rewardsRedeemed, icon: CheckCircle2, sub: 'Claimed rewards', highlight: false },
    { title: 'Active Campaigns', value: summary.activeCampaigns, icon: Megaphone, sub: 'Live loyalty rules', highlight: false },
  ];

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white p-5 rounded-2xl border border-slate-200/90 shadow-xs">
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0"></span>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-600 truncate">
              {business?.name || 'Your Business'}
            </span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-950 tracking-tight">
            Business Console Overview
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Real-time loyalty analytics &amp; performance for <span className="font-semibold text-slate-800">{business?.name || 'your venue'}</span>
          </p>
        </div>

        <div className="flex flex-wrap lg:flex-nowrap items-center gap-2 shrink-0">
          {/* Time Range Filter */}
          <div className="inline-flex p-1 bg-slate-50 border border-slate-200 rounded-xl text-xs shrink-0">
            {(['7d', '30d', 'all'] as const).map((range) => (
              <button
                key={range}
                onClick={() => setTimeRange(range)}
                className={`px-2.5 py-1 rounded-lg font-semibold transition whitespace-nowrap ${
                  timeRange === range
                    ? 'bg-amber-500 text-slate-950 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {range === '7d' ? '7 Days' : range === '30d' ? '30 Days' : 'All Time'}
              </button>
            ))}
          </div>

          <button
            onClick={loadMetrics}
            disabled={isRefreshing}
            className="p-2 text-slate-600 hover:text-amber-700 bg-white border border-slate-200 rounded-xl shadow-2xs hover:border-amber-300 transition shrink-0"
            title="Refresh Analytics"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin text-amber-600' : ''}`} />
          </button>

          <Link
            href="/client/qr"
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs px-3.5 py-2 rounded-xl shadow-sm shadow-amber-500/20 flex items-center gap-1.5 transition active:scale-[0.99] whitespace-nowrap shrink-0"
          >
            <QrCode className="w-3.5 h-3.5" />
            <span>Counter Kiosk</span>
          </Link>

          <Link
            href="/client/campaigns/create"
            className="bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold text-xs px-3.5 py-2 rounded-xl border border-amber-200 flex items-center gap-1.5 transition active:scale-[0.99] whitespace-nowrap shrink-0"
          >
            <Megaphone className="w-3.5 h-3.5 text-amber-600" />
            <span>New Campaign</span>
          </Link>
        </div>
      </div>

      {/* 8 SaaS Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((c, i) => {
          const Icon = c.icon;
          return (
            <div
              key={i}
              className={`p-5 rounded-2xl border transition flex flex-col justify-between ${
                c.highlight
                  ? 'bg-gradient-to-br from-white to-amber-50/50 border-amber-200/90 text-slate-900 shadow-xs hover:border-amber-300'
                  : 'bg-white border-slate-200/90 text-slate-900 shadow-xs hover:border-amber-200 hover:shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase tracking-wider truncate text-slate-500">
                  {c.title}
                </span>
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                    c.highlight
                      ? 'bg-amber-100 text-amber-700 border-amber-200'
                      : 'bg-amber-50 text-amber-600 border-amber-200/60'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
              </div>

              <div className="mt-4">
                <div className="text-3xl font-bold tracking-tight tabular-nums leading-none text-slate-950">
                  {loading ? '—' : c.value}
                </div>
                <div className="flex items-center gap-1.5 mt-2.5 text-xs font-medium text-slate-500">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      Number(c.value) > 0
                        ? c.highlight
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                        : 'bg-slate-300'
                    }`}
                  />
                  <span className="truncate">{c.sub}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Intelligence KPI Strip (from Analytics) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Repeat Customers</span>
            <div className="text-2xl font-black text-slate-950 mt-1">{summary.retentionRate || 0}%</div>
            <p className="text-[11px] text-slate-400 mt-0.5">{summary.repeatCustomers || 0} repeat customers</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Reward Claim Rate</span>
            <div className="text-2xl font-black text-slate-950 mt-1">{redemptionRate}%</div>
            <p className="text-[11px] text-slate-400 mt-0.5">{summary.rewardsRedeemed} of {summary.rewardsUnlocked} claimed</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
            <Gift className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Estimated Sales</span>
            <div className="text-2xl font-black text-slate-950 mt-1">₹{estimatedRevenue.toLocaleString()}</div>
            <p className="text-[11px] text-slate-400 mt-0.5">~{summary.avgVisitsPerMember || '0.0'} visits / customer</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Charts Grid: Visits Over Time + Busiest Shop Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Visits Trajectory Chart (2 cols) */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-950">Customer Visits (Last 7 Days)</h2>
              <p className="text-xs text-slate-500">Last 7 days customer check-in traffic</p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-amber-700 font-bold bg-amber-50 border border-amber-200 px-3 py-1 rounded-full">
              <TrendingUp className="w-3.5 h-3.5 text-amber-600" />
              <span>Live Updates</span>
            </div>
          </div>

          <div className="h-64 w-full pt-2">
            {visitsData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={visitsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="visitGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      color: '#0f172a',
                      border: '1px solid #fde68a',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="visits"
                    stroke="#d97706"
                    strokeWidth={3}
                    fillOpacity={1}
                    fill="url(#visitGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                No visit trends recorded yet.
              </div>
            )}
          </div>
        </div>

        {/* Busiest Shop Hours BarChart (1 col) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-600 uppercase tracking-wider">
              <Flame className="w-3.5 h-3.5" /> Busy Hours
            </div>
            <h2 className="text-base font-bold text-slate-950 mt-1">Busiest Shop Hours</h2>
            <p className="text-xs text-slate-500 mt-0.5">When most customers visit</p>
          </div>

          <div className="h-64 w-full pt-2">
            {hourlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hourlyData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                  <XAxis
                    dataKey="hour"
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 10, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      borderRadius: '12px',
                      color: '#0f172a',
                      border: '1px solid #fde68a',
                      fontSize: '12px',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                    }}
                  />
                  <Bar dataKey="visits" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-400">
                Collecting hourly timestamps...
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Campaign Performance (from Analytics) */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-bold text-slate-950 text-base">Campaign Performance</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              How each loyalty campaign is performing
            </p>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
            {campaigns.length} Active Campaign{campaigns.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-100">
              <tr>
                <th className="px-6 py-3.5">Campaign Name</th>
                <th className="px-6 py-3.5">Milestone Target</th>
                <th className="px-6 py-3.5 text-center">Visits Logged</th>
                <th className="px-6 py-3.5 text-center">Rewards Unlocked</th>
                <th className="px-6 py-3.5 text-center">Counter Redeemed</th>
                <th className="px-6 py-3.5">Completion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {campaigns.length > 0 ? (
                campaigns.map((cmp: any) => {
                  const rate = cmp.totalUnlocked > 0 ? Math.round((cmp.totalRedeemed / cmp.totalUnlocked) * 100) : 0;
                  return (
                    <tr key={cmp.id} className="hover:bg-amber-50/30 transition">
                      <td className="px-6 py-4 font-bold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 border border-amber-200 flex items-center justify-center font-bold">
                            <Sparkles className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="font-bold text-slate-900 text-sm">{cmp.name}</div>
                            <div className="text-[11px] text-slate-400 font-normal">{cmp.rewardTitle}</div>
                          </div>
                        </div>
                      </td>

                      <td className="px-6 py-4 text-slate-600 font-medium">
                        <span className="px-2.5 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200/60 text-xs font-semibold">
                          {cmp.target} Visits
                        </span>
                      </td>

                      <td className="px-6 py-4 text-center font-bold text-slate-900">
                        {cmp.totalVisits || summary.todayVisits}
                      </td>

                      <td className="px-6 py-4 text-center font-bold text-amber-600">
                        {cmp.totalUnlocked || summary.rewardsUnlocked}
                      </td>

                      <td className="px-6 py-4 text-center font-bold text-emerald-600">
                        {cmp.totalRedeemed || summary.rewardsRedeemed}
                      </td>

                      <td className="px-6 py-4">
                        <div className="w-36">
                          <div className="flex items-center justify-between text-[11px] mb-1 font-semibold">
                            <span className="text-slate-700">{rate || redemptionRate}%</span>
                            <span className="text-slate-400 text-[10px]">completed</span>
                          </div>
                          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-amber-500 to-amber-400 transition-all duration-500"
                              style={{ width: `${Math.max(5, rate || redemptionRate)}%` }}
                            ></div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-slate-400">
                    No active campaign metrics recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Bottom Grid: Recent Activity + Top Loyal Customers */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity Feed (1 col) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-bold text-slate-950">Recent Activity</h2>
              <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-semibold">
                Live Feed
              </span>
            </div>

            <div className="space-y-3.5">
              {data?.recentActivity && data.recentActivity.length > 0 ? (
                data.recentActivity.map((act: any, idx: number) => (
                  <div key={idx} className="flex items-start gap-3 text-xs">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        act.type === 'VISIT'
                          ? 'bg-amber-50 text-amber-600 border border-amber-200/70'
                          : 'bg-amber-100 text-amber-700 border border-amber-200'
                      }`}
                    >
                      {act.type === 'VISIT' ? (
                        <Footprints className="w-3.5 h-3.5" />
                      ) : (
                        <Gift className="w-3.5 h-3.5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-slate-800 truncate">{act.title}</div>
                      <div className="text-[11px] text-slate-400 truncate">{act.subtitle}</div>
                    </div>
                    <div className="text-[10px] text-slate-400 shrink-0 font-mono">
                      {new Date(act.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400 py-8 text-center">
                  No recent activity logged yet.
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100">
            <Link
              href="/client/visits"
              className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center justify-between"
            >
              <span>View Full Visits Ledger</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Top Loyal Customers Table (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs flex flex-col justify-between">
          <div>
            <div className="p-5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-950">Top Loyal Customers</h2>
                <p className="text-xs text-slate-500">Most frequent visitors at your business</p>
              </div>
              <Link
                href="/client/customers"
                className="text-xs font-bold text-amber-600 hover:text-amber-700 flex items-center gap-1"
              >
                <span>All Customers</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                  <tr>
                    <th className="px-6 py-3">Customer</th>
                    <th className="px-6 py-3">Total Visits</th>
                    <th className="px-6 py-3">Total Stamps</th>
                    <th className="px-6 py-3">Points</th>
                    <th className="px-6 py-3">Last Visit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data?.topCustomers && data.topCustomers.length > 0 ? (
                    data.topCustomers.map((cust: any) => (
                      <tr key={cust.id} className="hover:bg-amber-50/30 transition">
                        <td className="px-6 py-3.5 font-bold text-slate-900 flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-800 border border-amber-200 flex items-center justify-center font-bold text-[10px]">
                            {cust.user.name.charAt(0)}
                          </div>
                          <div>
                            <div>{cust.user.name}</div>
                            <div className="text-[10px] text-slate-400 font-normal">{cust.user.email}</div>
                          </div>
                        </td>
                        <td className="px-6 py-3.5 font-bold text-slate-800">{cust.totalVisits}</td>
                        <td className="px-6 py-3.5 font-bold text-amber-600">{cust.totalStamps}</td>
                        <td className="px-6 py-3.5 font-mono text-slate-700">{cust.totalPoints} pts</td>
                        <td className="px-6 py-3.5 text-slate-500">
                          {cust.lastVisitAt ? new Date(cust.lastVisitAt).toLocaleDateString() : 'Never'}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                        No customers registered yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
