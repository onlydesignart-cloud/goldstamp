'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../lib/auth-context';
import {
  QrCode,
  LogOut,
  ShoppingBag,
  BookOpen,
} from 'lucide-react';

export const ClientNavbar: React.FC = () => {
  const pathname = usePathname();
  const { user, business, logout } = useAuth();

  const isAuthPage =
    pathname?.startsWith('/client/login') ||
    pathname?.startsWith('/client/register') ||
    pathname?.startsWith('/client/verify-email');

  if (isAuthPage) return null;

  return (
    <header className="bg-white border-b border-slate-200 text-slate-900 sticky top-0 z-40 transition-colors shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Brand & Venue Display */}
          <div className="flex items-center gap-3 sm:gap-5">
            <Link href="/client/dashboard" className="flex items-center gap-2.5 group py-1 shrink-0">
              <img
                src="/images/logo.png"
                alt="GoldStamp"
                className="h-8 w-auto object-contain hover:opacity-95 transition-opacity"
              />
              <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-amber-50 text-amber-800 border border-amber-200 uppercase tracking-wider hidden md:inline-block">
                Merchant Hub
              </span>
            </Link>

            {/* Top Left Corner: Business Owner Name + Business Venue Name */}
            <div className="hidden sm:flex flex-col justify-center pl-4 border-l border-slate-200 text-xs">
              <div className="flex items-center gap-1.5 font-bold text-slate-900 tracking-wide">
                <span className="h-2 w-2 rounded-full bg-emerald-500"></span>
                <span className="text-slate-900 font-semibold">{user?.name || 'Business Owner'}</span>
                <span className="text-[9px] px-1.5 py-0.2 rounded font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                  {user?.role === 'BUSINESS_STAFF' ? 'Staff' : 'Owner'}
                </span>
              </div>
              <span className="text-[11px] text-slate-500 font-medium pl-3.5 leading-tight">
                {business?.name || 'Active Venue'}
              </span>
            </div>
          </div>

          {/* Quick Counter Kiosk & Actions */}
          <div className="flex items-center gap-2">
            <Link
              href="/client/catalog"
              className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Catalog</span>
            </Link>
            <Link
              href="/client/table-qr"
              className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>Tables</span>
            </Link>
            <Link
              href="/client/orders"
              className="md:hidden inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>Orders</span>
            </Link>
            <Link
              href="/client/qr"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shadow-xs transition active:scale-95"
            >
              <QrCode className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Counter Kiosk</span>
              <span className="sm:hidden">QR</span>
            </Link>

            {/* Signout Button */}
            <div className="flex items-center pl-2.5 sm:pl-3 border-l border-slate-200">
              <button
                onClick={logout}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition text-xs font-medium"
                title="Sign Out of Merchant Hub"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden md:inline">Logout</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
