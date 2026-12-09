export interface IndustryCatalogMeta {
  slug: string;
  catalogTitle: string;
  catalogSubtitle: string;
  actionLabel: string;
  emptyNote: string;
  locationLabel: string;
  locationPlaceholder: string;
  defaultCategories: string[];
  sampleItemPlaceholder: string;
}

const INDUSTRY_MAP: Record<string, IndustryCatalogMeta> = {
  cafe: {
    slug: 'cafe',
    catalogTitle: 'Digital Menu',
    catalogSubtitle: 'Browse our menu and place your order directly from your table or counter.',
    actionLabel: 'Place Order',
    emptyNote: 'Menu items will appear here once added by the cafe.',
    locationLabel: 'Table No. / Pickup',
    locationPlaceholder: 'e.g. Table 4 or Counter Pickup',
    defaultCategories: ['Coffee & Beverages', 'Snacks & Bakery', 'Combos & Specials'],
    sampleItemPlaceholder: 'e.g. Iced Caramel Latte',
  },
  salon: {
    slug: 'salon',
    catalogTitle: 'Services & Rate Card',
    catalogSubtitle: 'Explore our grooming & spa services and request your slot.',
    actionLabel: 'Request Service',
    emptyNote: 'Service menu will appear here once added by the salon.',
    locationLabel: 'Preferred Time / Stylist',
    locationPlaceholder: 'e.g. Walk-in Chair 2 or 5:30 PM',
    defaultCategories: ['Haircuts & Styling', 'Beard & Shave', 'Skin, Facial & Spa'],
    sampleItemPlaceholder: 'e.g. Classic Haircut + Wash',
  },
  pickleball: {
    slug: 'pickleball',
    catalogTitle: 'Courts, Sessions & Gear',
    catalogSubtitle: 'View court rates, paddle rentals, and refreshments.',
    actionLabel: 'Request Slot / Gear',
    emptyNote: 'Court rates and gear rentals will appear here.',
    locationLabel: 'Court # / Time Slot',
    locationPlaceholder: 'e.g. Court 2 · 7:00 PM',
    defaultCategories: ['Court Booking', 'Paddle & Ball Rental', 'Drinks & Hydration'],
    sampleItemPlaceholder: 'e.g. 1 Hour Peak Court Pass',
  },
  'box-cricket': {
    slug: 'box-cricket',
    catalogTitle: 'Turf Slots, Kits & Snacks',
    catalogSubtitle: 'Check turf hourly rates, kit add-ons, and match refreshments.',
    actionLabel: 'Request Slot / Add-on',
    emptyNote: 'Turf slots and add-ons will appear here.',
    locationLabel: 'Turf # / Match Time',
    locationPlaceholder: 'e.g. Turf A · 8:00 PM',
    defaultCategories: ['Turf Hourly Slots', 'Bat & Ball Add-ons', 'Refreshments'],
    sampleItemPlaceholder: 'e.g. 1 Hour Night Turf Booking',
  },
  gym: {
    slug: 'gym',
    catalogTitle: 'Plans, PT & Protein Bar',
    catalogSubtitle: 'Browse personal training sessions, day passes, and shakes.',
    actionLabel: 'Request Session / Order',
    emptyNote: 'Plans and bar items will appear here.',
    locationLabel: 'Floor / Counter Pickup',
    locationPlaceholder: 'e.g. Protein Bar Pickup or Morning PT',
    defaultCategories: ['Day Pass & Plans', 'Personal Training', 'Protein & Shakes'],
    sampleItemPlaceholder: 'e.g. Whey Chocolate Shake',
  },
  gaming: {
    slug: 'gaming',
    catalogTitle: 'Consoles, Rigs & Snacks',
    catalogSubtitle: 'Pick your gaming session or order snacks right to your seat.',
    actionLabel: 'Book Rig / Order',
    emptyNote: 'Gaming sessions and snacks will appear here.',
    locationLabel: 'PC / Console Seat #',
    locationPlaceholder: 'e.g. PS5 Booth 3 or PC-12',
    defaultCategories: ['PS5 & Console', 'PC & VR Rigs', 'Snacks & Energy Drinks'],
    sampleItemPlaceholder: 'e.g. PS5 1 Hour Duo Session',
  },
};

const DEFAULT_META: IndustryCatalogMeta = {
  slug: 'custom',
  catalogTitle: 'Products & Services',
  catalogSubtitle: 'Browse offerings and send a quick order or request directly.',
  actionLabel: 'Send Request',
  emptyNote: 'Items and services will appear here once added.',
  locationLabel: 'Table / Counter / Note',
  locationPlaceholder: 'e.g. Counter Pickup or Note',
  defaultCategories: ['Popular', 'Services', 'Add-ons'],
  sampleItemPlaceholder: 'e.g. Signature Package',
};

export function getIndustryCatalogMeta(business?: any): IndustryCatalogMeta {
  const rawSlug = String(
    business?.industry?.slug || business?.industryId || business?.industry?.name || ''
  )
    .toLowerCase()
    .trim();

  if (rawSlug.includes('cafe') || rawSlug.includes('coffee') || rawSlug.includes('bakery') || rawSlug.includes('restaurant')) {
    return INDUSTRY_MAP.cafe;
  }
  if (rawSlug.includes('salon') || rawSlug.includes('spa')) {
    return INDUSTRY_MAP.salon;
  }
  if (rawSlug.includes('pickle')) {
    return INDUSTRY_MAP.pickleball;
  }
  if (rawSlug.includes('cricket') || rawSlug.includes('turf')) {
    return INDUSTRY_MAP['box-cricket'];
  }
  if (rawSlug.includes('gym') || rawSlug.includes('fitness')) {
    return INDUSTRY_MAP.gym;
  }
  if (rawSlug.includes('gaming') || rawSlug.includes('esports')) {
    return INDUSTRY_MAP.gaming;
  }
  return DEFAULT_META;
}
