'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../lib/auth-context';
import { ADMIN_ROUTE_PREFIX } from '../config/adminRoute';
import {
  Store,
  Compass,
  LogOut,
  Menu,
  X,
  Shield,
  Building2,
  Users,
  Layers,
  CreditCard,
  BarChart2,
  ShieldAlert,
} from 'lucide-react';

export const AdminNavbar: React.FC = () => {
  const { logout } = useAuth();
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Overview', href: `${ADMIN_ROUTE_PREFIX}/dashboard`, icon: Shield },
    { label: 'Businesses', href: `${ADMIN_ROUTE_PREFIX}/businesses`, icon: Building2 },
    { label: 'Users & Customers', href: `${ADMIN_ROUTE_PREFIX}/users`, icon: Users },
    { label: 'Industries', href: `${ADMIN_ROUTE_PREFIX}/industries`, icon: Layers },
    { label: 'Subscriptions', href: `${ADMIN_ROUTE_PREFIX}/subscriptions`, icon: CreditCard },
    { label: 'Platform Analytics', href: `${ADMIN_ROUTE_PREFIX}/analytics`, icon: BarChart2 },
    { label: 'Settings & Security', href: `${ADMIN_ROUTE_PREFIX}/settings`, icon: ShieldAlert },
  ];

  return (
    <header className="bg-white border-b border-slate-200 text-slate-900 sticky top-0 z-40 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          {/* Mobile Hamburger + Brand */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100 transition"
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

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

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-t border-slate-200 px-4 py-3 space-y-1 shadow-md">
          {navLinks.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href || pathname?.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                  isActive
                    ? 'bg-amber-50 text-amber-900 font-bold border border-amber-200'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-600' : 'text-slate-400'}`} />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </div>
      )}
    </header>
  );
};
