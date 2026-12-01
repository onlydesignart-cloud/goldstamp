'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ADMIN_ROUTE_PREFIX } from '../config/adminRoute';
import {
  Shield,
  Building2,
  Users,
  Layers,
  CreditCard,
  BarChart2,
  ShieldAlert,
} from 'lucide-react';

export const AdminSidebar: React.FC = () => {
  const pathname = usePathname();

  const links = [
    { label: 'Overview', href: `${ADMIN_ROUTE_PREFIX}/dashboard`, icon: Shield },
    { label: 'Businesses', href: `${ADMIN_ROUTE_PREFIX}/businesses`, icon: Building2 },
    { label: 'Users & Customers', href: `${ADMIN_ROUTE_PREFIX}/users`, icon: Users },
    { label: 'Industries', href: `${ADMIN_ROUTE_PREFIX}/industries`, icon: Layers },
    { label: 'Subscriptions', href: `${ADMIN_ROUTE_PREFIX}/subscriptions`, icon: CreditCard },
    { label: 'Platform Analytics', href: `${ADMIN_ROUTE_PREFIX}/analytics`, icon: BarChart2 },
    { label: 'Settings & Security', href: `${ADMIN_ROUTE_PREFIX}/settings`, icon: ShieldAlert },
  ];

  return (
    <aside className="w-64 bg-white text-slate-700 min-h-[calc(100vh-4rem)] p-4 flex flex-col justify-between shrink-0 hidden md:flex border-r border-slate-200">
      <div>
        <div className="mb-6 px-3.5 py-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
          <div className="text-[10px] font-bold text-amber-800/80 uppercase tracking-wider flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            GoldStamp Admin
          </div>
          <div className="text-sm font-bold text-slate-900 mt-1">Platform Console</div>
        </div>

        <nav className="space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href || pathname?.startsWith(`${link.href}/`);

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-medium transition ${
                  isActive
                    ? 'bg-amber-50 text-amber-900 font-semibold border border-amber-200/70'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-amber-50/40'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-amber-600' : 'text-slate-400'}`} />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-slate-100 px-2 text-xs text-slate-400">
        <div>GoldStamp Admin v1.0</div>
      </div>
    </aside>
  );
};
