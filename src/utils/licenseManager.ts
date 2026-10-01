export type LicenseTier = 'free' | 'pro';

export interface LicenseInfo {
  tier: LicenseTier;
  planName?: string;
  sku?: string;
  activatedAt?: string;
  expiresAt?: string;
  isLifetime?: boolean;
  bazaarPurchaseToken?: string;
  isTrial?: boolean;
  trialDaysLeft?: number;
  trialTotalDays?: number;
  trialStartDate?: string;
  isTrialExpired?: boolean;
}

const STORAGE_KEY = 'shiftyar_license_info_v1';
const BAZAAR_PURCHASES_ARCHIVE_KEY = 'shiftyar_bazaar_purchases_v1';
const TRIAL_START_KEY = 'shiftyar_trial_start_date_v1';

export const TRIAL_TOTAL_DAYS = 10;

export const FREE_LIMITS = {
  maxWorkshops: 1,
  maxStaff: 3,
  maxMonthlyOverrides: 3,
  canExportOfficialA4: false,
  canExportFullBackup: false,
};

export interface BazaarProduct {
  sku: string;
  title: string;
  priceToman: number;
  originalPriceToman?: number;
  durationText: string;
  plan: 'lifetime';
  description: string;
}

// Single, fair lifetime product (No confusing monthly subscriptions!)
export const BAZAAR_LIFETIME_PRODUCT: BazaarProduct = {
  sku: 'shiftyar_vip_lifetime',
  title: 'لایسنس مادام‌العمر شیفت‌یار',
  priceToman: 49000,
  originalPriceToman: 129000,
  durationText: 'دسترسی همیشگی و دائمی (یک‌بار پرداخت)',
  plan: 'lifetime',
  description: 'یک‌بار پرداخت برای همیشه از طریق کافه بازار، بدون نیاز به تمدید یا اشتراک ماهانه',
};

// Legacy array maintained for backward compatibility where components map over products
export const BAZAAR_VIP_PRODUCTS: BazaarProduct[] = [BAZAAR_LIFETIME_PRODUCT];

export function getLicenseInfo(): LicenseInfo {
  try {
    // 1. Check if user already purchased the lifetime license
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed: LicenseInfo = JSON.parse(saved);
      if (parsed.tier === 'pro' && parsed.isLifetime) {
        return {
          ...parsed,
          isTrial: false,
          isTrialExpired: false,
          isLifetime: true,
        };
      }
    }

    // 2. Check or initialize 10-day free trial
    let trialStart = localStorage.getItem(TRIAL_START_KEY);
    const now = Date.now();

    if (!trialStart) {
      // First time installation/opening
      trialStart = new Date(now).toISOString();
      localStorage.setItem(TRIAL_START_KEY, trialStart);
    }

    const startDate = new Date(trialStart).getTime();
    const elapsedDays = Math.floor((now - startDate) / (24 * 60 * 60 * 1000));
    const daysLeft = Math.max(0, TRIAL_TOTAL_DAYS - elapsedDays);

    if (daysLeft > 0) {
      // During 10-day trial: Full access to all features (tier = 'pro')
      return {
        tier: 'pro',
        isTrial: true,
        trialDaysLeft: daysLeft,
        trialTotalDays: TRIAL_TOTAL_DAYS,
        trialStartDate: trialStart,
        isTrialExpired: false,
        isLifetime: false,
        planName: `دوره تست رایگان (${daysLeft} روز باقی‌مانده)`,
      };
    }

    // 3. Trial has expired and no lifetime purchase
    return {
      tier: 'free',
      isTrial: false,
      trialDaysLeft: 0,
      trialTotalDays: TRIAL_TOTAL_DAYS,
      trialStartDate: trialStart,
      isTrialExpired: true,
      isLifetime: false,
    };
  } catch (e) {
    console.error('Failed to parse license info', e);
  }

  return { tier: 'free', isTrialExpired: true };
}

export function saveLicenseInfo(info: LicenseInfo): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(info));
    window.dispatchEvent(new Event('shiftyar_license_changed'));
  } catch (e) {
    console.error('Failed to save license info', e);
  }
}

export function activateBazaarPlan(
  plan?: 'monthly' | 'annual' | 'lifetime',
  purchaseToken?: string
): LicenseInfo {
  const now = new Date();
  const token = purchaseToken || `bazaar_token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

  const licenseData: LicenseInfo = {
    tier: 'pro',
    planName: 'لایسنس مادام‌العمر شیفت‌یار (کافه بازار)',
    sku: BAZAAR_LIFETIME_PRODUCT.sku,
    activatedAt: now.toISOString(),
    isLifetime: true,
    isTrial: false,
    isTrialExpired: false,
    bazaarPurchaseToken: token,
  };

  saveLicenseInfo(licenseData);

  // Archive to simulate persistent Bazaar account purchase history
  try {
    const archive = JSON.parse(localStorage.getItem(BAZAAR_PURCHASES_ARCHIVE_KEY) || '[]');
    archive.unshift(licenseData);
    localStorage.setItem(BAZAAR_PURCHASES_ARCHIVE_KEY, JSON.stringify(archive.slice(0, 10)));
  } catch (e) {
    console.warn('Could not archive purchase history', e);
  }

  return licenseData;
}

export function activateProPlan(plan?: 'monthly' | 'annual' | 'lifetime'): void {
  activateBazaarPlan('lifetime');
}

export function restoreBazaarPurchases(): { success: boolean; license?: LicenseInfo; message: string } {
  try {
    const archiveRaw = localStorage.getItem(BAZAAR_PURCHASES_ARCHIVE_KEY);
    if (archiveRaw) {
      const archive: LicenseInfo[] = JSON.parse(archiveRaw);
      const activePurchase = archive.find((p) => p.tier === 'pro' && p.isLifetime);

      if (activePurchase) {
        saveLicenseInfo(activePurchase);
        return {
          success: true,
          license: activePurchase,
          message: 'لایسنس مادام‌العمر شما با موفقیت از حساب کافه بازار بازیابی شد.',
        };
      }
    }
  } catch (e) {
    console.error('Failed to restore bazaar purchases', e);
  }

  return {
    success: false,
    message: 'هیچ خرید فعالی در حساب کافه بازار متصل به این دستگاه یافت نشد.',
  };
}

export function resetToFreePlan(): void {
  saveLicenseInfo({ tier: 'free', isTrialExpired: true });
}

// Development and testing helpers
export function resetTrialForTesting(): void {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.setItem(TRIAL_START_KEY, new Date().toISOString());
  window.dispatchEvent(new Event('shiftyar_license_changed'));
}

export function expireTrialForTesting(): void {
  localStorage.removeItem(STORAGE_KEY);
  // Set start date 15 days in past
  const pastDate = new Date(Date.now() - 15 * 24 * 60 * 60 * 1000).toISOString();
  localStorage.setItem(TRIAL_START_KEY, pastDate);
  window.dispatchEvent(new Event('shiftyar_license_changed'));
}
