'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../lib/auth-context';
import { api } from '../../../lib/api';
import { DynamicQrGenerator } from '../../../components/DynamicQrGenerator';
import QRCode from 'qrcode';
import { QrCode, Building2, Download, Copy, ExternalLink, Check, BookOpen } from 'lucide-react';

export default function ClientQrPage() {
  const { business } = useAuth();
  const [branches, setBranches] = useState<any[]>([]);
  const [selectedBranchId, setSelectedBranchId] = useState<string>('');
  const [menuQrDataUrl, setMenuQrDataUrl] = useState<string>('');
  const [copiedMenuLink, setCopiedMenuLink] = useState(false);

  useEffect(() => {
    async function loadBranches() {
      if (!business) return;
      try {
        const res = await api.getBranches(business.id);
        if (res.success && res.data) {
          setBranches(res.data);
          if (res.data.length > 0) {
            setSelectedBranchId(res.data[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load branches:', err);
      }
    }
    loadBranches();
  }, [business]);

  const menuUrl =
    typeof window !== 'undefined' && business?.slug
      ? `${window.location.origin}/business/${business.slug}`
      : '';

  useEffect(() => {
    if (!menuUrl) return;
    QRCode.toDataURL(menuUrl, { width: 420, margin: 2 })
      .then((url) => setMenuQrDataUrl(url))
      .catch(() => {});
  }, [menuUrl]);

  const handleCopyMenuUrl = () => {
    if (!menuUrl) return;
    navigator.clipboard.writeText(menuUrl);
    setCopiedMenuLink(true);
    setTimeout(() => setCopiedMenuLink(false), 2000);
  };

  if (!business) {
    return (
      <div className="flex items-center justify-center min-h-[400px] text-slate-400 text-xs">
        Loading merchant counter kiosk...
      </div>
    );
  }

  const targetBusiness = business;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">QR Kiosk &amp; Table Menu QR</h1>
          <p className="text-xs text-slate-500 mt-1">
            Use the Dynamic Counter QR for stamp check-ins, and print the Static Table Menu QR so customers can browse your menu, order, and view offers on any phone browser.
          </p>
        </div>

        {branches.length > 0 && (
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-slate-400" />
            <select
              value={selectedBranchId}
              onChange={(e) => setSelectedBranchId(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 text-xs bg-white font-medium focus:ring-2 focus:ring-emerald-500/20 focus:outline-none"
            >
              <option value="">All Branches / Main</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.city})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start py-2">
        {/* 1. Dynamic Counter Stamp QR */}
        <div className="flex justify-center">
          <DynamicQrGenerator
            businessId={targetBusiness.id}
            businessName={targetBusiness.name}
            branchId={selectedBranchId || null}
          />
        </div>

        {/* 2. Printable Table / Web Menu & Order QR */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm space-y-5 text-center">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-bold">
              <BookOpen className="w-3.5 h-3.5" />
              Table / Counter Web Menu QR
            </span>
            <h2 className="text-lg font-bold text-slate-900">1-QR Menu, Ordering &amp; Reviews</h2>
            <p className="text-xs text-slate-500 max-w-sm mx-auto">
              Print and place this static QR on tables or your counter. Any phone camera opens your live web menu, ordering, Google Review, and loyalty card.
            </p>
          </div>

          <div className="w-56 h-56 mx-auto rounded-2xl border-2 border-amber-200 bg-white p-3 flex items-center justify-center shadow-inner">
            {menuQrDataUrl ? (
              <img src={menuQrDataUrl} alt="Table Menu QR" className="w-full h-full object-contain" />
            ) : (
              <QrCode className="w-16 h-16 text-slate-300 animate-pulse" />
            )}
          </div>

          {menuUrl && (
            <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-mono text-slate-600 truncate">
              {menuUrl}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-2.5">
            {menuQrDataUrl && (
              <a
                href={menuQrDataUrl}
                download={`${targetBusiness.slug || 'venue'}-menu-qr.png`}
                className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition"
              >
                <Download className="w-3.5 h-3.5" />
                Download Printable QR
              </a>
            )}
            <button
              type="button"
              onClick={handleCopyMenuUrl}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs flex items-center gap-1.5 transition"
            >
              {copiedMenuLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedMenuLink ? 'Copied!' : 'Copy Link'}
            </button>
            {menuUrl && (
              <a
                href={menuUrl}
                target="_blank"
                rel="noreferrer"
                className="px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center gap-1.5 transition"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                Preview
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
