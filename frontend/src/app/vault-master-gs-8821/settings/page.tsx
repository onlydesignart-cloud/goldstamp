'use client';

import React, { useState, useEffect } from 'react';
import { api } from '../../../lib/api';
import { CheckCircle2, Save, ShieldCheck, Bell, Clock } from 'lucide-react';

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveToast, setSaveToast] = useState<string | null>(null);

  // Simple & Effective Platform Settings
  const [oneStampPerDayDefault, setOneStampPerDayDefault] = useState(true);
  const [autoApproveBusinesses, setAutoApproveBusinesses] = useState(true);
  const [qrRefreshInterval, setQrRefreshInterval] = useState(60);
  const [supportEmail, setSupportEmail] = useState('support@goldstamp.app');
  const [broadcastEnabled, setBroadcastEnabled] = useState(false);
  const [broadcastMessage, setBroadcastMessage] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await api.getPlatformSettings();
        if (res.success && res.data) {
          const s = res.data;
          setAutoApproveBusinesses(s.autoApproveBusinesses !== false);
          setQrRefreshInterval(s.qrRefreshInterval || 60);
          setSupportEmail(s.supportEmail || 'support@goldstamp.app');
          if (s.broadcast) {
            setBroadcastEnabled(!!s.broadcast.enabled);
            setBroadcastMessage(s.broadcast.message || '');
          }
        }
      } catch (err) {
        console.error('Failed to load settings:', err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.updatePlatformSettings({
        autoApproveBusinesses,
        qrRefreshInterval: Number(qrRefreshInterval),
        supportEmail,
        oneStampPerDayDefault,
        broadcast: {
          enabled: broadcastEnabled,
          message: broadcastMessage,
        },
      });
      setSaveToast('Settings saved successfully!');
      setTimeout(() => setSaveToast(null), 3500);
    } catch (err) {
      console.error('Failed to save settings:', err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-xs text-slate-500">Loading settings...</div>;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Platform Settings &amp; Security</h1>
        <p className="text-xs text-slate-500 mt-1">
          Simple controls for anti-fraud stamp limits, QR security, and business approvals.
        </p>
      </div>

      {saveToast && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{saveToast}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-5">
        {/* Security Rules */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-amber-600" />
            <span>Stamp &amp; QR Security</span>
          </div>

          <div className="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
            <div>
              <div className="text-xs font-bold text-slate-900">1 Stamp Per Day Lock (Default)</div>
              <div className="text-[11px] text-slate-500">
                Stops customers from scanning multiple times on the same day without buying.
              </div>
            </div>
            <input
              type="checkbox"
              checked={oneStampPerDayDefault}
              onChange={(e) => setOneStampPerDayDefault(e.target.checked)}
              className="w-4 h-4 accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="flex items-center justify-between gap-4 py-2 border-b border-slate-100">
            <div>
              <div className="text-xs font-bold text-slate-900">Auto-Approve New Businesses</div>
              <div className="text-[11px] text-slate-500">
                New shops appear in the Customer App immediately after registration.
              </div>
            </div>
            <input
              type="checkbox"
              checked={autoApproveBusinesses}
              onChange={(e) => setAutoApproveBusinesses(e.target.checked)}
              className="w-4 h-4 accent-amber-500 cursor-pointer"
            />
          </div>

          <div className="space-y-2 pt-1">
            <label className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>Counter QR Refresh Time</span>
            </label>
            <div className="flex gap-2">
              {[30, 60, 120].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setQrRefreshInterval(sec)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                    qrRefreshInterval === sec
                      ? 'bg-amber-500 text-slate-950 border-amber-400'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50'
                  }`}
                >
                  {sec} Seconds
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Support & Announcements */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Bell className="w-4 h-4 text-amber-600" />
            <span>Support &amp; Notice Banner</span>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-800 block">Support Email</label>
            <input
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-4 pt-2">
            <div>
              <div className="text-xs font-bold text-slate-900">Show Announcement Banner</div>
              <div className="text-[11px] text-slate-500">Display a top notice message to all users</div>
            </div>
            <input
              type="checkbox"
              checked={broadcastEnabled}
              onChange={(e) => setBroadcastEnabled(e.target.checked)}
              className="w-4 h-4 accent-amber-500 cursor-pointer"
            />
          </div>

          {broadcastEnabled && (
            <input
              type="text"
              value={broadcastMessage}
              onChange={(e) => setBroadcastMessage(e.target.value)}
              placeholder="Enter notice message..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-900 focus:bg-white focus:border-amber-500 focus:outline-none"
            />
          )}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-sm transition flex items-center justify-center gap-2 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Settings'}</span>
        </button>
      </form>
    </div>
  );
}
