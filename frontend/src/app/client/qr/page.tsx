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
  const [tableNumber, setTableNumber] = useState<string>('Table 1');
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

  const cleanTable = tableNumber.trim();
  const menuUrl =
    typeof window !== 'undefined' && business?.slug
      ? `${window.location.origin}/menu/${business.slug}${cleanTable ? `?table=${encodeURIComponent(cleanTable)}` : ''}`
      : '';

  useEffect(() => {
    if (!menuUrl || !business) return;
    let active = true;
    QRCode.toDataURL(menuUrl, { width: 420, margin: 2 })
      .then((qrImgUrl) => {
        if (!active) return;
        const canvas = document.createElement('canvas');
        canvas.width = 600;
        canvas.height = 760;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setMenuQrDataUrl(qrImgUrl);
          return;
        }

        // White printable card background
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        // Amber top accent bar
        ctx.fillStyle = '#F59E0B';
        ctx.fillRect(0, 0, canvas.width, 18);

        // Business name
        ctx.fillStyle = '#0F172A';
        ctx.font = 'bold 30px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(business.name || 'GoldStamp Venue', 300, 74, 540);

        // Big Table Number pill
        const badgeText = cleanTable ? cleanTable.toUpperCase() : 'COUNTER MENU';
        ctx.fillStyle = '#FEF3C7';
        ctx.fillRect(140, 98, 320, 58);
        ctx.strokeStyle = '#F59E0B';
        ctx.lineWidth = 3;
        ctx.strokeRect(140, 98, 320, 58);

        ctx.fillStyle = '#92400E';
        ctx.font = 'bold 30px sans-serif';
        ctx.fillText(badgeText, 300, 138, 300);

        const img = new Image();
        img.onload = () => {
          if (!active) return;
          ctx.drawImage(img, 90, 182, 420, 420);

          ctx.fillStyle = '#0F172A';
          ctx.font = 'bold 24px sans-serif';
          ctx.fillText('Scan for Digital Menu & Order', 300, 650);

          ctx.fillStyle = '#64748B';
          ctx.font = '18px sans-serif';
          ctx.fillText('Point your phone camera · No app login required', 300, 688);

          ctx.fillStyle = '#D97706';
          ctx.font = 'bold 16px sans-serif';
          ctx.fillText('Powered by GoldStamp', 300, 730);

          setMenuQrDataUrl(canvas.toDataURL('image/png'));
        };
        img.src = qrImgUrl;
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [menuUrl, business, cleanTable]);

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
              Enter a Table Number below to print a dedicated QR card with the table number printed right on it.
            </p>
          </div>

          <div className="max-w-xs mx-auto text-left">
            <label className="block text-[11px] font-bold text-slate-700 mb-1">
              Table / Station Number (Printed on QR)
            </label>
            <input
              type="text"
              value={tableNumber}
              onChange={(e) => setTableNumber(e.target.value)}
              placeholder="e.g. Table 1, Table 4, Court 2"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="w-60 mx-auto rounded-2xl border-2 border-amber-200 bg-white p-2 flex items-center justify-center shadow-inner overflow-hidden">
            {menuQrDataUrl ? (
              <img src={menuQrDataUrl} alt="Printable Table Menu QR" className="w-full h-auto object-contain" />
            ) : (
              <div className="h-56 flex items-center justify-center">
                <QrCode className="w-16 h-16 text-slate-300 animate-pulse" />
              </div>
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
