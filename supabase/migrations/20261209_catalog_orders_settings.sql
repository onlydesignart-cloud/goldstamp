-- GoldStamp: Persistent tables for 1-QR Industry Catalog, Live Orders, and Platform Settings
-- Run this script once in your Supabase Dashboard -> SQL Editor

CREATE TABLE IF NOT EXISTS "BusinessCatalogItem" (
  id TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'Popular',
  price NUMERIC NOT NULL DEFAULT 0,
  description TEXT DEFAULT '',
  image TEXT DEFAULT '',
  badge TEXT DEFAULT '',
  available BOOLEAN NOT NULL DEFAULT TRUE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE "BusinessCatalogItem" ADD COLUMN IF NOT EXISTS image TEXT DEFAULT '';
ALTER TABLE "BusinessCatalogItem" ADD COLUMN IF NOT EXISTS badge TEXT DEFAULT '';

CREATE INDEX IF NOT EXISTS idx_catalog_business_id ON "BusinessCatalogItem" ("businessId");

CREATE TABLE IF NOT EXISTS "BusinessOrder" (
  id TEXT PRIMARY KEY,
  "businessId" TEXT NOT NULL,
  "userId" TEXT,
  "customerName" TEXT NOT NULL,
  "customerEmail" TEXT,
  "customerPhone" TEXT NOT NULL,
  "locationNote" TEXT DEFAULT '',
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  "totalAmount" NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'PENDING',
  "stampAwarded" BOOLEAN NOT NULL DEFAULT FALSE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_order_business_id ON "BusinessOrder" ("businessId");

CREATE TABLE IF NOT EXISTS "PlatformSettings" (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL DEFAULT '{}'::jsonb,
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Ensure client/API routes can read & write without RLS block
ALTER TABLE "BusinessCatalogItem" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "BusinessOrder" DISABLE ROW LEVEL SECURITY;
ALTER TABLE "PlatformSettings" DISABLE ROW LEVEL SECURITY;
