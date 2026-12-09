'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '../lib/auth-context';
import {
  LayoutDashboard,
  Megaphone,
  QrCode,
  CheckCircle2,
  Users,
  Footprints,
  BarChart3,
  CreditCard,
  UserCheck,
  Settings,
  Building2,
  BookOpen,
  ShoppingBag,
  Star,
  ExternalLink,
  Shield,
  Lock,
} from 'lucide-react';

export const ClientSidebar: React.FC = () => {
  const pathname = usePathname();
  const { business, user } = useAuth();

  const isStaff = user?.role === 'BUSINESS_STAFF';

  const staffLinks = [
    { label: 'Overview', href: '/client/dashboard', icon: LayoutDashboard },
    { label: 'Live Orders', href: '/client/orders', icon: ShoppingBag },
    { label: 'Dynamic QR Kiosk', href: '/client/qr', icon: QrCode },
    { label: 'Redemptions', href: '/client/redemptions', icon: CheckCircle2 },
    { label: 'Visits Ledger', href: '/client/visits', icon: Footprints },
    { label: 'Customers', href: '/client/customers', icon: Users },
  ];

  const ownerLinks = [
    { label: 'Overview', href: '/client/dashboard', icon: LayoutDashboard },
    { label: 'Loyalty Reward', href: '/client/campaigns', icon: Megaphone },
    { label: 'Menu / Catalog', href: '/client/catalog', icon: BookOpen },
    { label: 'Table Menu QRs', href: '/client/table-qr', icon: QrCode },
    { label: 'Live Orders', href: '/client/orders', icon: ShoppingBag },
    { label: 'Dynamic QR Kiosk', href: '/client/qr', icon: QrCode },
    { label: 'Redemptions', href: '/client/redemptions', icon: CheckCircle2 },
    { label: 'Visits Ledger', href: '/client/visits', icon: Footprints },
    { label: 'Customers', href: '/client/customers', icon: Users },
    { label: 'Reviews', href: '/client/reviews', icon: Star },
    { label: 'Staff Logins', href: '/client/staff', icon: UserCheck },
    { label: 'Subscription', href: '/client/subscription', icon: CreditCard },
    { label: 'Settings', href: '/client/settings', icon: Settings },
    { label: 'Business Profile', href: '/client/profile', icon: Building2 },
  ];

  const links = isStaff ? staffLinks : ownerLinks;

  return (
    <aside className="w-64 bg-white border-r border-slate-200 min-h-[calc(100vh-4rem)] p-4 flex flex-col justify-between shrink-0 hidden md:flex">
      <div>
        <div className="mb-6 px-3.5 py-3 rounded-xl bg-amber-50/70 border border-amber-200/80 text-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold text-amber-800/70 uppercase tracking-wider">
              Active Tenant
            </span>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
              {isStaff ? 'STAFF MODE' : 'OWNER'}
            </span>
          </div>

          <div className="text-sm font-bold text-slate-900 truncate mt-1.5">
            {business ? business.name : 'Business Console'}
          </div>

          {user && (
            <div className="text-[11px] text-slate-500 truncate mt-0.5 font-medium">
              Owner: <span className="font-semibold text-amber-800">{user.name}</span>
            </div>
          )}
        </div>

        <nav className="space-y-1">
          {links.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href;

            return (
              <Link
                key={link.href}
                href={link.href}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-amber-50 text-amber-900 font-semibold border border-amber-200/70'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-amber-50/40'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-600' : 'text-slate-400'}`} />
                <span>{link.label}</span>
              </Link>
            );
          })}
        </nav>

        {isStaff && (
          <div className="mt-4 p-3 rounded-xl bg-amber-50/70 border border-amber-200/60 text-amber-900 text-[11px] space-y-1">
            <div className="flex items-center gap-1.5 font-bold">
              <Lock className="w-3 h-3 text-amber-700" />
              <span>RBAC Scope Active</span>
            </div>
            <p className="text-[10px] text-amber-700 leading-tight">
              Counter permissions only. Billing and campaign management are hidden for staff logins.
            </p>
          </div>
        )}
      </div>

      <div className="pt-4 border-t border-slate-100 px-2 text-xs text-slate-400">
        <div>Gold Stamp SaaS Client v1.0</div>
        <div className="text-[10px] text-slate-400">
          Role: <span className="font-semibold text-slate-600">{user?.role || 'BUSINESS_OWNER'}</span>
        </div>
      </div>
    </aside>
  );
};
