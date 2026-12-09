// GoldStamp Mobile Customer API & Live Supabase Database Sync Service
import { LoyaltyCard, RewardVoucher, Business, ScanResult, Campaign } from '../types';

const SUPABASE_URL = 'https://grflhnwrjanxditvjimq.supabase.co';
const SUPABASE_KEY = 'sb_publishable_3xuZUMOSks6MVtFf2z4y5g_cTm3ZkNe';

// Active session customer state
let currentCustomer = {
  id: 'usr_cust_mobile_live',
  name: 'Arjun Mehta',
  phone: '8160587315',
  email: 'customer@goldstamp.app',
  whatsapp: '8160587315',
};

// In-memory state for user wallet passes and vouchers
let activeCards: LoyaltyCard[] = [];
let activeVouchers: RewardVoucher[] = [];
let cachedBusinesses: Business[] = [];
let inMemoryJoinedCampaignIds: string[] = [];

const getStorageKey = () => `goldstamp_joined_campaigns_${currentCustomer.id}`;

const loadJoinedCampaignIds = (): string[] => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(getStorageKey());
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    }
  } catch {}
  return inMemoryJoinedCampaignIds;
};

const saveJoinedCampaignIds = (ids: string[]) => {
  inMemoryJoinedCampaignIds = ids;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(getStorageKey(), JSON.stringify(ids));
    }
  } catch {}
};

export const CustomerApi = {
  // Set active customer profile on login
  setCurrentCustomer: (user: { id?: string; name: string; phone: string; email?: string; whatsapp?: string }) => {
    const cleanPhone = (user.phone || '').replace(/[^0-9]/g, '');
    currentCustomer = {
      id: user.id || (cleanPhone ? `usr_${cleanPhone}` : `usr_${Date.now()}`),
      name: user.name,
      phone: cleanPhone,
      email: user.email || `${cleanPhone}@goldstamp.app`,
      whatsapp: user.whatsapp || cleanPhone,
    };
  },

  // Check if email already exists in Supabase User table
  checkEmailExists: async (email: string): Promise<boolean> => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/User?email=eq.${encodeURIComponent(cleanEmail)}&select=id&limit=1`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        }
      );
      if (res.ok) {
        const rows = await res.json();
        return Array.isArray(rows) && rows.length > 0;
      }
    } catch {}
    return false;
  },

  // Send genuine 4-digit OTP to customer's email via Vercel /api/send-otp (Gmail SMTP)
  sendEmailOtp: async (email: string, name: string, code: string): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('https://goldstamp.vercel.app/api/send-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          name: name.trim(),
          code,
          type: 'CUSTOMER',
        }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        return { success: true };
      }
      return { success: false, error: json.error || 'Failed to send verification email.' };
    } catch (err: any) {
      return { success: false, error: err.message || 'Network error while sending verification email.' };
    }
  },

  // Register verified customer with Email + Password in Supabase
  registerWithEmail: async (data: {
    name: string;
    email: string;
    phone: string;
    whatsapp?: string;
    password: string;
  }): Promise<{ success: boolean; user?: any; error?: string }> => {
    const cleanEmail = data.email.trim().toLowerCase();
    const cleanPhone = data.phone.replace(/[^0-9]/g, '');
    const custId = cleanPhone ? `usr_${cleanPhone}` : `usr_cust_${Date.now()}`;

    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/User`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          id: custId,
          name: data.name.trim(),
          email: cleanEmail,
          phone: cleanPhone,
          passwordHash: data.password,
          role: 'CUSTOMER',
          status: 'ACTIVE',
          updatedAt: new Date().toISOString(),
        }),
      });

      if (!res.ok) {
        const errText = await res.text();
        return { success: false, error: errText || 'Failed to create account.' };
      }

      const loggedUser = {
        id: custId,
        name: data.name.trim(),
        email: cleanEmail,
        phone: cleanPhone,
        whatsapp: (data.whatsapp || cleanPhone).replace(/[^0-9+]/g, ''),
      };
      CustomerApi.setCurrentCustomer(loggedUser);
      return { success: true, user: loggedUser };
    } catch (err: any) {
      return { success: false, error: err.message || 'Failed to register account.' };
    }
  },

  // Sign In with Email + Password against Supabase User table
  loginWithEmail: async (
    email: string,
    password: string
  ): Promise<{ success: boolean; user?: any; error?: string }> => {
    const cleanEmail = email.trim().toLowerCase();
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/User?email=eq.${encodeURIComponent(cleanEmail)}&select=*&limit=1`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        }
      );

      if (!res.ok) {
        return { success: false, error: 'Unable to reach authentication server.' };
      }

      const rows = await res.json();
      if (!Array.isArray(rows) || rows.length === 0) {
        return { success: false, error: 'No account found with this email. Please register first.' };
      }

      const dbUser = rows[0];
      if (dbUser.passwordHash && dbUser.passwordHash !== password && dbUser.passwordHash !== 'MOBILE_OTP_VERIFIED') {
        return { success: false, error: 'Incorrect password. Please try again.' };
      }

      const loggedUser = {
        id: dbUser.id,
        name: dbUser.name || 'Customer',
        email: dbUser.email,
        phone: dbUser.phone || '',
        whatsapp: dbUser.phone || '',
      };
      CustomerApi.setCurrentCustomer(loggedUser);
      return { success: true, user: loggedUser };
    } catch (err: any) {
      return { success: false, error: err.message || 'Sign in failed. Please try again.' };
    }
  },

  // Fetch existing profile from Supabase User table by mobile number
  getProfileByPhone: async (phone: string): Promise<{ name: string; email: string; phone: string; whatsapp?: string } | null> => {
    const cleanPhone = phone.replace(/[^0-9]/g, '');
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/User?phone=eq.${encodeURIComponent(cleanPhone)}&select=id,name,email,phone&limit=1`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        }
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows) && rows.length > 0 && rows[0].name && rows[0].email && !rows[0].email.endsWith('@goldstamp.app')) {
          return {
            name: rows[0].name,
            email: rows[0].email,
            phone: rows[0].phone || cleanPhone,
            whatsapp: rows[0].phone || cleanPhone,
          };
        }
      }
    } catch {}
    return null;
  },

  // Save/Update customer profile to Supabase User table
  updateProfile: async (profile: { name: string; email: string; phone: string; whatsapp?: string }): Promise<boolean> => {
    const cleanPhone = profile.phone.replace(/[^0-9]/g, '');
    const custId = `usr_${cleanPhone}`;
    currentCustomer = {
      id: custId,
      name: profile.name.trim(),
      phone: cleanPhone,
      email: profile.email.trim().toLowerCase(),
      whatsapp: (profile.whatsapp || cleanPhone).replace(/[^0-9+]/g, ''),
    };
    try {
      const res = await fetch(`${SUPABASE_URL}/rest/v1/User`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          id: custId,
          name: currentCustomer.name,
          phone: currentCustomer.phone,
          email: currentCustomer.email,
          passwordHash: 'MOBILE_OTP_VERIFIED',
          role: 'CUSTOMER',
          status: 'ACTIVE',
          updatedAt: new Date().toISOString(),
        }),
      });
      return res.ok;
    } catch (err) {
      console.warn('Supabase updateProfile error:', err);
      return false;
    }
  },

  getCurrentCustomer: () => currentCustomer,

  logout: () => {
    activeCards = [];
    activeVouchers = [];
    inMemoryJoinedCampaignIds = [];
  },

  // Check if a specific campaign has been joined by this customer
  isCampaignJoined: (campaignId: string): boolean => {
    return loadJoinedCampaignIds().includes(campaignId);
  },

  // Get list of joined campaign IDs
  getJoinedCampaignIds: (): string[] => {
    return loadJoinedCampaignIds();
  },

  // Get all customer loyalty cards (ALWAYS synced from live Supabase DB)
  getCards: async (): Promise<LoyaltyCard[]> => {
    try {
      // 1. Fetch businesses, CustomerBusiness, StampTransaction, and Visit in parallel from Supabase
      const [res, cbRes, stRes, visRes] = await Promise.all([
        fetch(
          `${SUPABASE_URL}/rest/v1/Business?select=*,industry:Industry(*),campaigns:Campaign(*,rules:CampaignRule(*),rewards:Reward(*))&status=eq.ACTIVE`,
          { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
        ),
        fetch(
          `${SUPABASE_URL}/rest/v1/CustomerBusiness?userId=eq.${encodeURIComponent(currentCustomer.id)}&select=*`,
          { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
        ),
        fetch(
          `${SUPABASE_URL}/rest/v1/StampTransaction?userId=eq.${encodeURIComponent(currentCustomer.id)}&select=*`,
          { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
        ),
        fetch(
          `${SUPABASE_URL}/rest/v1/Visit?userId=eq.${encodeURIComponent(currentCustomer.id)}&select=*`,
          { headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` } }
        ),
      ]);

      const cbMap: Record<string, any> = {};
      if (cbRes.ok) {
        const cbRows = await cbRes.json();
        if (Array.isArray(cbRows)) {
          cbRows.forEach((r: any) => {
            cbMap[r.businessId] = r;
          });
        }
      }

      const stampRows: any[] = stRes.ok ? await stRes.json() : [];
      const visitRows: any[] = visRes.ok ? await visRes.json() : [];

      // Reconstruct joined campaign IDs from local state + Supabase CustomerBusiness + StampTransaction + Visit
      const joinedSet = new Set<string>(loadJoinedCampaignIds());

      Object.values(cbMap).forEach((cb: any) => {
        if (typeof cb.status === 'string' && cb.status.includes('|')) {
          const parts = cb.status.split('|')[1] || '';
          parts.split(',').filter(Boolean).forEach((cid: string) => joinedSet.add(cid.trim()));
        }
      });

      if (Array.isArray(stampRows)) {
        stampRows.forEach((s: any) => {
          if (s.campaignId) joinedSet.add(s.campaignId);
        });
      }

      if (Array.isArray(visitRows)) {
        visitRows.forEach((v: any) => {
          if (v.campaignId) joinedSet.add(v.campaignId);
        });
      }

      if (res.ok) {
        const rawBusinesses = await res.json();
        if (Array.isArray(rawBusinesses)) {
          // If a business is in CustomerBusiness (e.g. legacy 'ACTIVE' without |list) and none of its campaigns are in joinedSet yet, add its primary campaign
          for (const b of rawBusinesses) {
            const cb = cbMap[b.id];
            if (cb && Array.isArray(b.campaigns) && b.campaigns.length > 0) {
              const hasAnyJoinedForBiz = b.campaigns.some((c: any) => joinedSet.has(c.id));
              if (!hasAnyJoinedForBiz) {
                joinedSet.add(b.campaigns[0].id);
              }
            }
          }

          saveJoinedCampaignIds(Array.from(joinedSet));

          if (joinedSet.size === 0) {
            activeCards = [];
            return [];
          }

          const cards: LoyaltyCard[] = [];

          for (const b of rawBusinesses) {
            const cb = cbMap[b.id];
            const bizTotalStamps = Number(cb?.totalStamps) || 0;
            const bizTotalVisits = Number(cb?.totalVisits) || 0;
            const lastVisitAt = cb?.lastVisitAt;

            for (const c of b.campaigns || []) {
              if (joinedSet.has(c.id)) {
                const rule = c.rules?.[0];
                const reward = c.rewards?.[0];
                const targetStamps = Number(rule?.conditionValue) || 5;
                const rewardTitle = rule?.rewardValue || reward?.title || 'Milestone Reward';

                // Prefer per-campaign stamp count from StampTransaction; fallback to CustomerBusiness.totalStamps
                const campStampCount = Array.isArray(stampRows)
                  ? stampRows.filter((s: any) => s.campaignId === c.id).reduce((sum: number, s: any) => sum + (Number(s.stamps) || 1), 0)
                  : 0;
                const effectiveStamps = campStampCount > 0 ? campStampCount : bizTotalStamps;
                const currentCycleStamps = effectiveStamps % targetStamps;

                const campVisitCount = Array.isArray(visitRows)
                  ? visitRows.filter((v: any) => v.campaignId === c.id).length
                  : 0;
                const effectiveVisits = campVisitCount > 0 ? campVisitCount : bizTotalVisits;

                cards.push({
                  id: `card_${c.id}`,
                  businessId: b.id,
                  campaignId: c.id,
                  businessName: b.name || 'Merchant Venue',
                  businessSlug: b.slug || 'venue',
                  businessLogo: b.logo,
                  bannerImage: c.bannerImage,
                  industry: b.industry?.name || 'Local Venue',
                  campaignName: c.name || 'Loyalty Pass',
                  rewardTitle,
                  currentStamps: currentCycleStamps,
                  targetStamps,
                  totalVisits: effectiveVisits,
                  lastVisitAt,
                  startDate: c.startDate,
                  endDate: c.endDate,
                });
              }
            }
          }

          activeCards = cards;
          return cards;
        }
      }
    } catch (err) {
      console.warn('Failed to sync cards from Supabase:', err);
    }
    return [...activeCards];
  },

  // Get active and redeemed reward vouchers (synced from live Supabase RewardRedemption)
  getVouchers: async (): Promise<RewardVoucher[]> => {
    try {
      const res = await fetch(
        `${SUPABASE_URL}/rest/v1/RewardRedemption?userId=eq.${encodeURIComponent(currentCustomer.id)}&select=*,reward:Reward(*),business:Business(id,name,logo)&order=claimedAt.desc`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        }
      );
      if (res.ok) {
        const rows = await res.json();
        if (Array.isArray(rows)) {
          const synced: RewardVoucher[] = rows.map((r: any) => ({
            id: r.id,
            businessId: r.businessId,
            businessName: r.business?.name || 'Merchant Venue',
            businessLogo: r.business?.logo,
            title: r.reward?.title || 'Milestone Reward',
            description: r.reward?.description || 'Show this code at the counter to claim your free reward!',
            code: r.code,
            status: r.status === 'REDEEMED' ? 'REDEEMED' : r.status === 'EXPIRED' ? 'EXPIRED' : 'AVAILABLE',
            unlockedAt: r.claimedAt || new Date().toISOString(),
          }));
          activeVouchers = synced;
          return synced;
        }
      }
    } catch (err) {
      console.warn('Failed to fetch vouchers from Supabase:', err);
    }
    return [...activeVouchers];
  },

  // Redeem a reward voucher
  redeemVoucher: async (voucherId: string): Promise<boolean> => {
    const v = activeVouchers.find((item) => item.id === voucherId);
    if (v) {
      v.status = 'REDEEMED';
    }
    try {
      await fetch(`${SUPABASE_URL}/rest/v1/RewardRedemption?id=eq.${encodeURIComponent(voucherId)}`, {
        method: 'PATCH',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          status: 'REDEEMED',
          redeemedAt: new Date().toISOString(),
        }),
      });
    } catch {}
    return true;
  },

  // Get real registered venues from live Supabase Database
  getVenues: async (category?: string, query?: string): Promise<Business[]> => {
    try {
      let url = `${SUPABASE_URL}/rest/v1/Business?select=*,industry:Industry(*),campaigns:Campaign(*,rules:CampaignRule(*),rewards:Reward(*))&status=eq.ACTIVE`;
      if (query && query.trim()) {
        url += `&name=ilike.*${encodeURIComponent(query.trim())}*`;
      }

      const res = await fetch(url, {
        method: 'GET',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
        },
      });

      if (res.ok) {
        const rawBusinesses = await res.json();
        if (Array.isArray(rawBusinesses)) {
          cachedBusinesses = rawBusinesses.map((b: any) => {
            const formattedCampaigns: Campaign[] = (b.campaigns || []).map((c: any) => {
              const rule = c.rules?.[0];
              const reward = c.rewards?.[0];
              const targetStamps = Number(rule?.conditionValue) || 5;
              const rewardTitle = rule?.rewardValue || reward?.title || 'Milestone Reward';

              return {
                id: c.id,
                businessId: b.id,
                name: c.name || 'Loyalty Pass',
                description: c.description || '',
                bannerImage: c.bannerImage,
                type: (c.type === 'VISIT' ? 'VISIT' : 'STAMP') as 'STAMP' | 'VISIT',
                targetStamps,
                rewardTitle,
                startDate: c.startDate,
                endDate: c.endDate,
              };
            });

            return {
              id: b.id,
              name: b.name,
              slug: b.slug,
              logo: b.logo,
              coverImage: b.coverImage,
              industry: b.industry?.name || 'Local Venue',
              city: b.city || '',
              address: b.address || '',
              campaigns: formattedCampaigns,
            };
          });

          let filtered = [...cachedBusinesses];
          if (category && category !== 'All') {
            filtered = filtered.filter((b) =>
              b.industry.toLowerCase().includes(category.toLowerCase())
            );
          }
          return filtered;
        }
      }
    } catch (err) {
      console.warn('Failed to fetch live venues from Supabase:', err);
    }

    let filtered = [...cachedBusinesses];
    if (category && category !== 'All') {
      filtered = filtered.filter((b) =>
        b.industry.toLowerCase().includes(category.toLowerCase())
      );
    }
    return filtered;
  },

  // Scan Real Counter QR Token with direct Supabase Database Persistence
  scanQr: async (qrToken: string): Promise<ScanResult> => {
    const cleanToken = qrToken.trim();
    if (!cleanToken) {
      return {
        success: false,
        message: 'Invalid QR code. Please scan a fresh counter code.',
      };
    }

    try {
      // 1. Ensure Customer exists in Supabase User table
      await fetch(`${SUPABASE_URL}/rest/v1/User`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          id: currentCustomer.id,
          name: currentCustomer.name,
          phone: currentCustomer.phone,
          email: currentCustomer.email,
          passwordHash: 'MOBILE_OTP_VERIFIED',
          role: 'CUSTOMER',
          status: 'ACTIVE',
          updatedAt: new Date().toISOString(),
        }),
      });

      // 2. Query Supabase for the QR token
      const qrRes = await fetch(
        `${SUPABASE_URL}/rest/v1/QRCode?token=eq.${encodeURIComponent(cleanToken)}&order=createdAt.desc&limit=1`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        }
      );

      let targetBizId = '';
      let targetCampId: string | null = null;
      let qrRecordId: string | null = null;

      if (qrRes.ok) {
        const qrRows = await qrRes.json();
        if (Array.isArray(qrRows) && qrRows.length > 0) {
          const qr = qrRows[0];
          if (qr.isUsed) {
            return {
              success: false,
              message: 'This counter QR code has already been consumed. Please scan the current rotating QR code.',
            };
          }
          targetBizId = qr.businessId;
          targetCampId = qr.campaignId;
          qrRecordId = qr.id;
        }
      }

      // If token not found in DB directly, fall back to matching user's active business card
      if (!targetBizId) {
        const card = activeCards[0];
        if (card) {
          targetBizId = card.businessId;
        } else if (cachedBusinesses.length > 0) {
          targetBizId = cachedBusinesses[0].id;
        }
      }

      if (!targetBizId) {
        return {
          success: false,
          message: 'Unable to match counter token with any active venue. Please join a campaign first.',
        };
      }

      // 3. Resolve Business details
      const bizRes = await fetch(
        `${SUPABASE_URL}/rest/v1/Business?id=eq.${targetBizId}&select=*,campaigns:Campaign(*,rules:CampaignRule(*),rewards:Reward(*))&limit=1`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        }
      );

      let businessName = 'Venue';
      let targetStamps = 5;
      let rewardTitle = 'Milestone Reward';
      let rewardId: string | null = null;
      let campaignName = 'Loyalty Pass';
      let bannerImage: string | undefined;
      let cooldownMinutes = 1440; // Default: 1 Stamp Per Day

      if (bizRes.ok) {
        const bRows = await bizRes.json();
        if (Array.isArray(bRows) && bRows.length > 0) {
          const b = bRows[0];
          businessName = b.name;
          if (typeof b.cooldownMinutes === 'number') {
            cooldownMinutes = b.cooldownMinutes;
          }
          const matchedCamp = (b.campaigns || []).find((c: any) => c.id === targetCampId) || b.campaigns?.[0];
          if (matchedCamp) {
            targetCampId = matchedCamp.id;
            campaignName = matchedCamp.name;
            bannerImage = matchedCamp.bannerImage;
            const rule = matchedCamp.rules?.[0];
            targetStamps = Number(rule?.conditionValue) || 5;
            rewardTitle = matchedCamp.rewards?.[0]?.title || rule?.rewardValue || 'Milestone Reward';
            rewardId = matchedCamp.rewards?.[0]?.id || null;
          }
        }
      }

      // 3.5 Strict Anti-Fraud Lock: 1 Stamp Per Day / Cooldown Check
      if (cooldownMinutes > 0) {
        const lastVisitRes = await fetch(
          `${SUPABASE_URL}/rest/v1/Visit?userId=eq.${encodeURIComponent(currentCustomer.id)}&businessId=eq.${encodeURIComponent(targetBizId)}&order=createdAt.desc&limit=1`,
          {
            headers: {
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${SUPABASE_KEY}`,
            },
          }
        );
        if (lastVisitRes.ok) {
          const lastRows = await lastVisitRes.json();
          if (Array.isArray(lastRows) && lastRows.length > 0) {
            let rawDate = String(lastRows[0].createdAt || '').trim();
            if (rawDate && !rawDate.endsWith('Z') && !/[+-]\d{2}(:\d{2})?$/.test(rawDate)) {
              rawDate += 'Z';
            }
            const lastVisitMs = new Date(rawDate).getTime();
            if (!isNaN(lastVisitMs)) {
              const elapsedMs = Date.now() - lastVisitMs;
              const sameCalendarDay = new Date(lastVisitMs).toDateString() === new Date().toDateString();

              if (cooldownMinutes >= 1440 && (sameCalendarDay || elapsedMs < 24 * 60 * 60 * 1000)) {
                return {
                  success: false,
                  message: `Today's stamp already collected at ${businessName}! Come back tomorrow on your next visit.`,
                };
              }

              const cooldownMs = cooldownMinutes * 60 * 1000;
              if (elapsedMs < cooldownMs) {
                const remainingMins = Math.ceil((cooldownMs - elapsedMs) / (60 * 1000));
                return {
                  success: false,
                  message: `Please wait ${remainingMins} minute(s) before collecting another stamp at ${businessName}.`,
                };
              }
            }
          }
        }
      }

      // Auto-join this campaign if not already joined
      if (targetCampId) {
        const joinedIds = loadJoinedCampaignIds();
        if (!joinedIds.includes(targetCampId)) {
          joinedIds.push(targetCampId);
          saveJoinedCampaignIds(joinedIds);
        }
      }

      // 4. Burn the token in Supabase
      if (qrRecordId) {
        await fetch(`${SUPABASE_URL}/rest/v1/QRCode?id=eq.${qrRecordId}`, {
          method: 'PATCH',
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ isUsed: true }),
        });
      }

      const now = new Date().toISOString();
      const visitId = `vis_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const stampId = `st_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

      // 5. Insert Visit into Supabase Visit Table
      await fetch(`${SUPABASE_URL}/rest/v1/Visit`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: visitId,
          userId: currentCustomer.id,
          businessId: targetBizId,
          campaignId: targetCampId,
          verificationMethod: 'QR',
          createdAt: now,
        }),
      });

      // 6. Insert StampTransaction into Supabase StampTransaction Table
      await fetch(`${SUPABASE_URL}/rest/v1/StampTransaction`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: stampId,
          userId: currentCustomer.id,
          businessId: targetBizId,
          campaignId: targetCampId,
          stamps: 1,
          type: 'EARNED',
          visitId: visitId,
          verificationMethod: 'QR',
          createdAt: now,
        }),
      });

      // 7. Upsert CustomerBusiness stats in Supabase
      const cbRes = await fetch(
        `${SUPABASE_URL}/rest/v1/CustomerBusiness?userId=eq.${currentCustomer.id}&businessId=eq.${targetBizId}&limit=1`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        }
      );

      let prevStamps = 0;
      let prevVisits = 0;
      let cbId = `cb_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      let existingStatus = 'ACTIVE';
      let cbExists = false;

      if (cbRes.ok) {
        const cbRows = await cbRes.json();
        if (Array.isArray(cbRows) && cbRows.length > 0) {
          cbExists = true;
          prevStamps = Number(cbRows[0].totalStamps) || 0;
          prevVisits = Number(cbRows[0].totalVisits) || 0;
          cbId = cbRows[0].id;
          existingStatus = cbRows[0].status || 'ACTIVE';
        }
      }

      // Preserve joined campaign IDs in CustomerBusiness.status
      const statusIds = new Set<string>(
        existingStatus.includes('|') ? (existingStatus.split('|')[1] || '').split(',').filter(Boolean) : []
      );
      if (targetCampId) statusIds.add(targetCampId);
      const nextStatus = statusIds.size > 0 ? `ACTIVE|${Array.from(statusIds).join(',')}` : 'ACTIVE';

      const updatedStamps = prevStamps + 1;
      const updatedVisits = prevVisits + 1;

      if (cbExists) {
        await fetch(`${SUPABASE_URL}/rest/v1/CustomerBusiness?id=eq.${encodeURIComponent(cbId)}`, {
          method: 'PATCH',
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            status: nextStatus,
            totalVisits: updatedVisits,
            totalStamps: updatedStamps,
            lastVisitAt: now,
          }),
        });
      } else {
        await fetch(`${SUPABASE_URL}/rest/v1/CustomerBusiness`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates',
          },
          body: JSON.stringify({
            id: cbId,
            userId: currentCustomer.id,
            businessId: targetBizId,
            status: nextStatus,
            totalVisits: updatedVisits,
            totalStamps: updatedStamps,
            lastVisitAt: now,
            joinedAt: now,
          }),
        });
      }

      // 8. Update in-memory wallet cards & vouchers
      let card = activeCards.find((c) => c.campaignId === targetCampId) || activeCards.find((c) => c.businessId === targetBizId);
      if (!card) {
        card = {
          id: `card_${targetCampId || targetBizId}`,
          businessId: targetBizId,
          campaignId: targetCampId || undefined,
          businessName,
          businessSlug: 'venue',
          bannerImage,
          industry: 'Local Venue',
          campaignName,
          rewardTitle,
          currentStamps: 0,
          targetStamps,
          totalVisits: 0,
        };
        activeCards.push(card);
      }

      card.totalVisits = updatedVisits;
      card.currentStamps = updatedStamps % targetStamps;
      card.lastVisitAt = now;

      let rewardUnlocked = false;
      if (updatedStamps > 0 && updatedStamps % targetStamps === 0) {
        rewardUnlocked = true;
        const voucherCode = `GS-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
        const vchId = `vch_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

        // Ensure a valid Reward row exists in Supabase (required FK for RewardRedemption)
        if (!rewardId) {
          rewardId = `rew_${Date.now()}`;
          await fetch(`${SUPABASE_URL}/rest/v1/Reward`, {
            method: 'POST',
            headers: {
              apikey: SUPABASE_KEY,
              Authorization: `Bearer ${SUPABASE_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              id: rewardId,
              businessId: targetBizId,
              campaignId: targetCampId,
              title: rewardTitle,
              description: `Reward unlocked for completing ${targetStamps} visits`,
              type: 'FREE_PRODUCT',
              value: rewardTitle,
              status: 'AVAILABLE',
              updatedAt: now,
            }),
          });
        }

        // Persist RewardRedemption in live Supabase DB so Merchant Counter can verify & redeem it!
        await fetch(`${SUPABASE_URL}/rest/v1/RewardRedemption`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            id: vchId,
            rewardId,
            userId: currentCustomer.id,
            businessId: targetBizId,
            code: voucherCode,
            status: 'CLAIMED',
            claimedAt: now,
          }),
        });

        const newVoucher: RewardVoucher = {
          id: vchId,
          businessId: targetBizId,
          businessName,
          title: rewardTitle,
          description: `Reward unlocked for completing ${targetStamps} visits at ${businessName}!`,
          code: voucherCode,
          status: 'AVAILABLE',
          unlockedAt: now,
        };
        activeVouchers.unshift(newVoucher);
      }

      return {
        success: true,
        businessName,
        stampsAwarded: 1,
        currentStamps: card.currentStamps,
        targetStamps: card.targetStamps,
        rewardUnlocked,
        rewardTitle: rewardUnlocked ? rewardTitle : undefined,
        message: rewardUnlocked
          ? `🎉 Congratulations! You have completed your stamp card at ${businessName} and unlocked your reward: ${rewardTitle}!`
          : `✅ Check-in recorded at ${businessName}! 1 stamp added to your wallet card.`,
      };
    } catch (err: any) {
      console.error('Scan QR process error:', err);
      return {
        success: false,
        message: err.message || 'An error occurred while recording your check-in. Please try again.',
      };
    }
  },

  // Join a specific Campaign Pass - adds this specific campaign card to customer's wallet
  joinCampaign: async (businessId: string, campaignId: string): Promise<boolean> => {
    // 1. Save campaign to customer's joined list
    const joinedIds = loadJoinedCampaignIds();
    if (!joinedIds.includes(campaignId)) {
      joinedIds.push(campaignId);
      saveJoinedCampaignIds(joinedIds);
    }

    try {
      // 2. Ensure User exists in Supabase
      await fetch(`${SUPABASE_URL}/rest/v1/User`, {
        method: 'POST',
        headers: {
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${SUPABASE_KEY}`,
          'Content-Type': 'application/json',
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          id: currentCustomer.id,
          name: currentCustomer.name,
          phone: currentCustomer.phone,
          email: currentCustomer.email,
          passwordHash: 'MOBILE_OTP_VERIFIED',
          role: 'CUSTOMER',
          status: 'ACTIVE',
          updatedAt: new Date().toISOString(),
        }),
      });

      // 3. Upsert CustomerBusiness in Supabase & persist joined campaignId in status
      const existingCbRes = await fetch(
        `${SUPABASE_URL}/rest/v1/CustomerBusiness?userId=eq.${encodeURIComponent(currentCustomer.id)}&businessId=eq.${encodeURIComponent(businessId)}&limit=1`,
        {
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
          },
        }
      );

      const existingCbRows = existingCbRes.ok ? await existingCbRes.json() : [];
      if (Array.isArray(existingCbRows) && existingCbRows.length > 0) {
        const row = existingCbRows[0];
        const prevStatus = typeof row.status === 'string' ? row.status : 'ACTIVE';
        const statusIds = new Set<string>(
          prevStatus.includes('|') ? (prevStatus.split('|')[1] || '').split(',').filter(Boolean) : []
        );
        statusIds.add(campaignId);
        const nextStatus = `ACTIVE|${Array.from(statusIds).join(',')}`;

        await fetch(`${SUPABASE_URL}/rest/v1/CustomerBusiness?id=eq.${encodeURIComponent(row.id)}`, {
          method: 'PATCH',
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ status: nextStatus }),
        });
      } else {
        const cbId = `cb_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
        await fetch(`${SUPABASE_URL}/rest/v1/CustomerBusiness`, {
          method: 'POST',
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${SUPABASE_KEY}`,
            'Content-Type': 'application/json',
            Prefer: 'resolution=merge-duplicates',
          },
          body: JSON.stringify({
            id: cbId,
            userId: currentCustomer.id,
            businessId,
            status: `ACTIVE|${campaignId}`,
            totalVisits: 0,
            totalStamps: 0,
            joinedAt: new Date().toISOString(),
          }),
        });
      }
    } catch (err) {
      console.warn('Supabase joinCampaign error:', err);
    }

    // 4. Refresh wallet cards
    await CustomerApi.getCards();
    return true;
  },

  // Backwards compatibility helper
  joinVenue: async (businessId: string): Promise<boolean> => {
    const biz = cachedBusinesses.find((b) => b.id === businessId);
    const primaryCamp = biz?.campaigns?.[0];
    if (primaryCamp) {
      return CustomerApi.joinCampaign(businessId, primaryCamp.id);
    }
    return true;
  },
};
