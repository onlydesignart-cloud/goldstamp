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

const memoryStore = new Map<string, any>([['global', { ...DEFAULT_SETTINGS }]]);

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const key = searchParams.get('key') || 'global';

  try {
    const supabase = createClient();
    const { data, error } = await supabase
      .from('PlatformSettings')
      .select('value')
      .eq('key', key)
      .maybeSingle();

    if (!error && data?.value) {
      const merged = key === 'global' ? { ...DEFAULT_SETTINGS, ...data.value } : data.value;
      memoryStore.set(key, merged);
      return NextResponse.json({ success: true, data: merged });
    }
  } catch {
    // Fall back to memoryStore
  }

  return NextResponse.json({
    success: true,
    data: memoryStore.get(key) ?? (key === 'global' ? DEFAULT_SETTINGS : {}),
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const key = typeof body?.key === 'string' && body.key.trim() ? body.key.trim() : 'global';

    let nextValue: any;
    if (key === 'global') {
      const prev = memoryStore.get('global') || DEFAULT_SETTINGS;
      nextValue = {
        ...prev,
        ...body,
        broadcast: {
          enabled: Boolean(body?.broadcast?.enabled),
          message: typeof body?.broadcast?.message === 'string' ? body.broadcast.message.trim() : '',
        },
      };
    } else {
      nextValue = body?.value ?? {};
    }

    memoryStore.set(key, nextValue);

    try {
      const supabase = createClient();
      await supabase.from('PlatformSettings').upsert(
        {
          key,
          value: nextValue,
          updatedAt: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );
    } catch {
      // Optional fallback
    }

    return NextResponse.json({ success: true, data: nextValue });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Failed to update settings' },
      { status: 400 }
    );
  }
}
