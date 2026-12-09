import { NextResponse } from 'next/server';
import { createClient } from '../../../utils/supabase/client';

export interface PlatformSettingsPayload {
  autoApproveBusinesses: boolean;
  qrRefreshInterval: number;
  supportEmail: string;
  oneStampPerDayDefault?: boolean;
  broadcast: {
    enabled: boolean;
    message: string;
  };
}

const DEFAULT_SETTINGS: PlatformSettingsPayload = {
  autoApproveBusinesses: true,
  qrRefreshInterval: 60,
  supportEmail: 'support@goldstamp.app',
  oneStampPerDayDefault: true,
  broadcast: {
    enabled: false,
    message: '',
  },
};

// Shared server-side fallback in case Supabase PlatformSettings table is not yet provisioned
let cachedSettings: PlatformSettingsPayload = { ...DEFAULT_SETTINGS };

export async function GET() {
  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('PlatformSettings')
      .select('value')
      .eq('key', 'global')
      .maybeSingle();

    if (!error && data?.value) {
      cachedSettings = { ...DEFAULT_SETTINGS, ...data.value };
      return NextResponse.json({ success: true, data: cachedSettings });
    }
  } catch {
    // Fall back to cachedSettings
  }

  return NextResponse.json({ success: true, data: cachedSettings });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const nextSettings: PlatformSettingsPayload = {
      ...cachedSettings,
      ...body,
      broadcast: {
        enabled: Boolean(body?.broadcast?.enabled),
        message: typeof body?.broadcast?.message === 'string' ? body.broadcast.message.trim() : '',
      },
    };
    cachedSettings = nextSettings;

    try {
      const supabase = createClient();
      await supabase.from('PlatformSettings').upsert(
        {
          key: 'global',
          value: nextSettings,
          updatedAt: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );
    } catch {
      // Table optional; cachedSettings still holds live value on server
    }

    return NextResponse.json({ success: true, data: nextSettings });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update platform settings' },
      { status: 400 }
    );
  }
}
