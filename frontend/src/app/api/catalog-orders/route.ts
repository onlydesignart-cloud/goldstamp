import { NextResponse } from 'next/server';
import { createClient } from '../../../utils/supabase/client';

export interface CatalogItem {
  id: string;
  businessId: string;
  name: string;
  category: string;
  price: number;
  description?: string;
  image?: string;
  badge?: string;
  available: boolean;
  createdAt: string;
}

export interface OrderLineItem {
  itemId: string;
  name: string;
  price: number;
  qty: number;
}

export interface BusinessOrder {
  id: string;
  businessId: string;
  userId?: string | null;
  customerName: string;
  customerEmail?: string;
  customerPhone: string;
  locationNote?: string;
  items: OrderLineItem[];
  totalAmount: number;
  status: 'PENDING' | 'PREPARING' | 'COMPLETED' | 'CANCELLED';
  stampAwarded: boolean;
  createdAt: string;
}

// Server-side in-memory store (hybrid with Supabase tables when available)
const catalogByBiz = new Map<string, CatalogItem[]>();
const ordersByBiz = new Map<string, BusinessOrder[]>();

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const businessId = searchParams.get('businessId');
  const scope = searchParams.get('scope') || 'all'; // 'catalog' | 'orders' | 'all'

  if (!businessId) {
    return NextResponse.json({ success: false, error: 'businessId is required' }, { status: 400 });
  }

  let catalog: CatalogItem[] = catalogByBiz.get(businessId) || [];
  let orders: BusinessOrder[] = ordersByBiz.get(businessId) || [];

  try {
    const supabase = createClient();
    if (scope === 'catalog' || scope === 'all') {
      const { data, error } = await supabase
        .from('BusinessCatalogItem')
        .select('*')
        .eq('businessId', businessId)
        .order('createdAt', { ascending: false });
      if (!error && Array.isArray(data)) {
        catalog = data as CatalogItem[];
        catalogByBiz.set(businessId, catalog);
      }
    }
    if (scope === 'orders' || scope === 'all') {
      const { data, error } = await supabase
        .from('BusinessOrder')
        .select('*')
        .eq('businessId', businessId)
        .order('createdAt', { ascending: false });
      if (!error && Array.isArray(data)) {
        orders = data as BusinessOrder[];
        ordersByBiz.set(businessId, orders);
      }
    }
  } catch {
    // Optional Supabase tables; fallback memory store continues seamlessly
  }

  return NextResponse.json({
    success: true,
    data: { catalog, orders },
  });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { action } = body;

    if (action === 'SAVE_CATALOG_ITEM') {
      const { businessId, id, name, category, price, description, image, badge, available = true } = body;
      if (!businessId || !name) {
        return NextResponse.json({ success: false, error: 'businessId and name are required' }, { status: 400 });
      }
      const list = catalogByBiz.get(businessId) || [];
      const item: CatalogItem = {
        id: id || `cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        businessId,
        name: String(name).trim(),
        category: String(category || 'Popular').trim(),
        price: Number(price || 0),
        description: description ? String(description).trim() : '',
        image: image ? String(image).trim() : '',
        badge: badge ? String(badge).trim() : '',
        available: Boolean(available),
        createdAt: new Date().toISOString(),
      };
      const existingIdx = list.findIndex((i) => i.id === item.id);
      if (existingIdx >= 0) {
        list[existingIdx] = { ...list[existingIdx], ...item };
      } else {
        list.unshift(item);
      }
      catalogByBiz.set(businessId, list);

      try {
        const supabase = createClient();
        await supabase.from('BusinessCatalogItem').upsert(item, { onConflict: 'id' });
      } catch {}

      return NextResponse.json({ success: true, data: item });
    }

    if (action === 'DELETE_CATALOG_ITEM') {
      const { businessId, id } = body;
      if (!businessId || !id) {
        return NextResponse.json({ success: false, error: 'businessId and id are required' }, { status: 400 });
      }
      const list = (catalogByBiz.get(businessId) || []).filter((i) => i.id !== id);
      catalogByBiz.set(businessId, list);

      try {
        const supabase = createClient();
        await supabase.from('BusinessCatalogItem').delete().eq('id', id).eq('businessId', businessId);
      } catch {}

      return NextResponse.json({ success: true });
    }

    if (action === 'CREATE_ORDER') {
      const {
        businessId,
        userId,
        customerName,
        customerEmail,
        customerPhone,
        locationNote,
        items,
      } = body;

      if (!businessId || !customerName || !Array.isArray(items) || items.length === 0) {
        return NextResponse.json(
          { success: false, error: 'Your name and at least one item are required.' },
          { status: 400 }
        );
      }

      const cleanItems: OrderLineItem[] = items.map((it: any) => ({
        itemId: String(it.itemId || it.id || ''),
        name: String(it.name || 'Item'),
        price: Number(it.price || 0),
        qty: Math.max(1, Number(it.qty || 1)),
      }));

      const totalAmount = cleanItems.reduce((sum, it) => sum + it.price * it.qty, 0);
      const order: BusinessOrder = {
        id: `ord_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        businessId,
        userId: userId || null,
        customerName: String(customerName).trim(),
        customerEmail: customerEmail ? String(customerEmail).trim().toLowerCase() : undefined,
        customerPhone: customerPhone ? String(customerPhone).trim() : '',
        locationNote: locationNote ? String(locationNote).trim() : '',
        items: cleanItems,
        totalAmount,
        status: 'PENDING',
        stampAwarded: false,
        createdAt: new Date().toISOString(),
      };

      const existing = ordersByBiz.get(businessId) || [];
      existing.unshift(order);
      ordersByBiz.set(businessId, existing);

      try {
        const supabase = createClient();
        await supabase.from('BusinessOrder').insert(order);
      } catch {}

      return NextResponse.json({ success: true, data: order });
    }

    if (action === 'UPDATE_ORDER_ITEMS') {
      const { businessId, orderId, items, locationNote } = body;
      if (!businessId || !orderId || !Array.isArray(items) || items.length === 0) {
        return NextResponse.json(
          { success: false, error: 'businessId, orderId, and at least one item are required' },
          { status: 400 }
        );
      }
      const cleanItems: OrderLineItem[] = items.map((it: any) => ({
        itemId: String(it.itemId || it.id || ''),
        name: String(it.name || 'Item'),
        price: Number(it.price || 0),
        qty: Math.max(1, Number(it.qty || 1)),
      }));
      const totalAmount = cleanItems.reduce((sum, it) => sum + it.price * it.qty, 0);

      const list = ordersByBiz.get(businessId) || [];
      const idx = list.findIndex((o) => o.id === orderId);
      if (idx >= 0) {
        list[idx] = {
          ...list[idx],
          items: cleanItems,
          totalAmount,
          locationNote: locationNote !== undefined ? String(locationNote).trim() : list[idx].locationNote,
        };
        ordersByBiz.set(businessId, list);
      }

      try {
        const supabase = createClient();
        const patch: any = { items: cleanItems, totalAmount };
        if (locationNote !== undefined) patch.locationNote = String(locationNote).trim();
        await supabase.from('BusinessOrder').update(patch).eq('id', orderId).eq('businessId', businessId);
      } catch {}

      return NextResponse.json({ success: true, data: idx >= 0 ? list[idx] : { id: orderId, items: cleanItems, totalAmount } });
    }

    if (action === 'UPDATE_ORDER_STATUS') {
      const { businessId, orderId, status, stampAwarded } = body;
      if (!businessId || !orderId || !status) {
        return NextResponse.json({ success: false, error: 'businessId, orderId, and status are required' }, { status: 400 });
      }
      const list = ordersByBiz.get(businessId) || [];
      const idx = list.findIndex((o) => o.id === orderId);
      if (idx >= 0) {
        list[idx] = {
          ...list[idx],
          status,
          stampAwarded: stampAwarded !== undefined ? Boolean(stampAwarded) : list[idx].stampAwarded,
        };
        ordersByBiz.set(businessId, list);
      }

      try {
        const supabase = createClient();
        const patch: any = { status };
        if (stampAwarded !== undefined) patch.stampAwarded = Boolean(stampAwarded);
        await supabase.from('BusinessOrder').update(patch).eq('id', orderId).eq('businessId', businessId);
      } catch {}

      return NextResponse.json({ success: true, data: idx >= 0 ? list[idx] : null });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Catalog/Order request failed' },
      { status: 500 }
    );
  }
}
