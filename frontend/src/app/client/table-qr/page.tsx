'use client';

import React, { useEffect, useState } from 'react';
import { useAuth } from '../../../lib/auth-context';
import QRCode from 'qrcode';
import { QrCode, Download, ExternalLink, Copy, Check } from 'lucide-react';

interface TableQrCardData {
  tableNumber: number;
  label: string;
  url: string;
  dataUrl: string;
}

async function renderPrintableTableQr(
  businessName: string,
  tableLabel: string,
  menuUrl: string
): Promise<string> {
  const qrImgUrl = await QRCode.toDataURL(menuUrl, { width: 420, margin: 2 });
  return new Promise((resolve) => {
    const canvas = document.createElement('canvas');
    canvas.width = 600;
    canvas.height = 760;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      resolve(qrImgUrl);
      return;
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = '#F59E0B';
    ctx.fillRect(0, 0, canvas.width, 18);

    ctx.fillStyle = '#0F172A';
    ctx.font = 'bold 30px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(businessName || 'GoldStamp Venue', 300, 74, 540);

    ctx.fillStyle = '#FEF3C7';
    ctx.fillRect(140, 98, 320, 58);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 3;
    ctx.strokeRect(140, 98, 320, 58);

    ctx.fillStyle = '#92400E';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(tableLabel.toUpperCase(), 300, 138, 300);

    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 90, 182, 420, 420);

      ctx.fillStyle = '#0F172A';
      ctx.font = 'bold 24px sans-serif';
      ctx.fillText('Scan for Digital Menu & Offers', 300, 650);

      ctx.fillStyle = '#64748B';
      ctx.font = '18px sans-serif';
      ctx.fillText('Point your phone camera · No app login required', 300, 688);

      ctx.fillStyle = '#D97706';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('Powered by GoldStamp', 300, 730);

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(qrImgUrl);
    img.src = qrImgUrl;
  });
}

export default function ClientTableQrPage() {
  const { business } = useAuth();
  const [tableCount, setTableCount] = useState<number>(6);
  const [labelPrefix, setLabelPrefix] = useState<string>('Table');
  const [qrBaseUrl, setQrBaseUrl] = useState<string>('');
  const [qrCards, setQrCards] = useState<TableQrCardData[]>([]);
  const [generating, setGenerating] = useState(false);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const origin = window.location.origin;
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
      fetch('/api/lan-ip')
        .then((r) => r.json())
        .then((j) => {
          if (j?.lanIp) {
            setQrBaseUrl(`http://${j.lanIp}:${window.location.port || '3000'}`);
          } else {
            setQrBaseUrl(origin);
          }
        })
        .catch(() => setQrBaseUrl(origin));
    } else {
      setQrBaseUrl(origin);
    }
  }, []);

  useEffect(() => {
    if (!business?.id || typeof window === 'undefined') return;
    try {
      const saved = localStorage.getItem(`gs_table_qr_cfg_${business.id}`);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.tableCount) setTableCount(Number(parsed.tableCount));
        if (parsed.labelPrefix) setLabelPrefix(String(parsed.labelPrefix));
      }
    } catch {}
  }, [business?.id]);

  useEffect(() => {
    if (!business?.slug || !qrBaseUrl || typeof window === 'undefined') return;
    const safeCount = Math.max(1, Math.min(50, Number(tableCount) || 1));
    const prefix = (labelPrefix || 'Table').trim();

    try {
      localStorage.setItem(
        `gs_table_qr_cfg_${business.id}`,
        JSON.stringify({ tableCount: safeCount, labelPrefix: prefix })
      );
    } catch {}

    let active = true;
    setGenerating(true);

    async function buildAll() {
      const cleanBase = qrBaseUrl.replace(/\/+$/, '');
      const list: TableQrCardData[] = [];
      for (let i = 1; i <= safeCount; i++) {
        const label = `${prefix} ${i}`;
        const url = `${cleanBase}/menu/${business?.slug}?table=${encodeURIComponent(label)}`;
        const dataUrl = await renderPrintableTableQr(business?.name || 'GoldStamp Venue', label, url);
        if (!active) return;
        list.push({ tableNumber: i, label, url, dataUrl });
      }
      if (active) {
        setQrCards(list);
        setGenerating(false);
      }
    }

    buildAll();
    return () => {
      active = false;
    };
  }, [business?.id, business?.slug, business?.name, tableCount, labelPrefix, qrBaseUrl]);

  const handleCopy = (url: string, idx: number) => {
    navigator.clipboard.writeText(url);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  };

  const handleDownloadAll = () => {
    qrCards.forEach((card, idx) => {
      setTimeout(() => {
        const a = document.createElement('a');
        a.href = card.dataUrl;
        a.download = `${business?.slug || 'venue'}-${card.label.toLowerCase().replace(/\s+/g, '-')}-qr.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, idx * 250);
    });
  };

  if (!business) {
    return (
      <div className="flex items-center justify-center min-h-[300px] text-xs text-slate-400">
        Loading table QR generator...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <QrCode className="w-6 h-6 text-amber-600" />
            Table Menu QRs ({qrCards.length})
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Generate a unique downloadable QR card for every table, court, or chair. Scanning opens your menu with that table number pre-filled.
          </p>
        </div>

        {qrCards.length > 0 && (
          <button
            type="button"
            onClick={handleDownloadAll}
            className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-2 self-start sm:self-auto shadow-xs transition"
          >
            <Download className="w-4 h-4" />
            Download All {qrCards.length} QRs
          </button>
        )}
      </div>

      {/* Generator Controls */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 shadow-xs">
        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1">
            How many tables / stations?
          </label>
          <input
            type="number"
            min={1}
            max={50}
            value={tableCount}
            onChange={(e) => setTableCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1">
            Label Prefix (Table / Court / Chair)
          </label>
          <input
            type="text"
            value={labelPrefix}
            onChange={(e) => setLabelPrefix(e.target.value)}
            placeholder="Table"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-800 mb-1">
            QR Base URL (For Phone Scan)
          </label>
          <input
            type="text"
            value={qrBaseUrl}
            onChange={(e) => setQrBaseUrl(e.target.value)}
            placeholder="https://goldstamp.vercel.app"
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-mono text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-amber-500/20"
          />
        </div>
      </div>

      {/* Grid of Unique Table QRs */}
      {generating && qrCards.length === 0 ? (
        <div className="p-10 text-center text-xs text-slate-500 bg-white border border-slate-200 rounded-2xl">
          Generating printable table QRs...
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {qrCards.map((card, idx) => (
            <div
              key={card.tableNumber}
              className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col justify-between space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black">
                  {card.label}
                </span>
                <a
                  href={card.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-semibold text-slate-500 hover:text-amber-700 flex items-center gap-1"
                >
                  <span>Preview</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>

              <div className="rounded-xl border border-slate-200 overflow-hidden bg-slate-50 p-2">
                <img src={card.dataUrl} alt={card.label} className="w-full h-auto object-contain" />
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={card.dataUrl}
                  download={`${business.slug || 'venue'}-${card.label.toLowerCase().replace(/\s+/g, '-')}-qr.png`}
                  className="flex-1 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                >
                  <Download className="w-3.5 h-3.5" />
                  Download PNG
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(card.url, idx)}
                  className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs flex items-center gap-1 transition"
                >
                  {copiedIdx === idx ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
