'use client';

import React from 'react';
import Link from 'next/link';
import { useAuth } from '../lib/auth-context';
import { ADMIN_ROUTE_PREFIX } from '../config/adminRoute';
import {
  Store,
  Compass,
  LogOut,
} from 'lucide-react';

export const AdminNavbar: React.FC = () => {
  const { logout } = useAuth();

  return (
    <header className="bg-white border-b border-slate-200 text-slate-900 sticky top-0 z-40 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Brand & Platform Badge */}
          <div className="flex items-center gap-4">
            <Link href={`${ADMIN_ROUTE_PREFIX}/dashboard`} className="flex items-center gap-2.5 py-1">
              <img
                src="/images/logo.png"
                alt="GoldStamp"
                className="h-8 w-auto object-contain"
              />
              <span className="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-amber-50 text-amber-800 border border-amber-200 uppercase tracking-wider hidden sm:inline-block">
                Super Admin
              </span>
            </Link>
          </div>

          {/* Quick Switchers & Sign Out */}
          <div className="flex items-center gap-2.5">
            <Link
              href="/client/dashboard"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold border border-amber-200 transition"
            >
              <Store className="w-3.5 h-3.5 text-amber-600" />
              <span className="hidden sm:inline">Merchant Portal</span>
            </Link>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold border border-slate-200 transition"
            >
              <Compass className="w-3.5 h-3.5 text-slate-500" />
              <span className="hidden sm:inline">Storefront</span>
            </Link>

            <div className="flex items-center pl-2.5 border-l border-slate-200">
              <button
                onClick={() => logout()}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition text-xs font-semibold"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
