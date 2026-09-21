export type LicenseTier = 'free' | 'pro';

export interface LicenseInfo {
  tier: LicenseTier;
  planName?: string;
  sku?: string;
  activatedAt?: string;
  expiresAt?: string;
  isLifetime?: boolean;
  bazaarPurchaseToken?: string;
}

const STORAGE_KEY = 'shiftyar_license_info_v1';
const BAZAAR_PURCHASES_ARCHIVE_KEY = 'shiftyar_bazaar_purchases_v1';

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
  plan: 'monthly' | 'annual' | 'lifetime';
  description: string;
}

export const BAZAAR_VIP_PRODUCTS: BazaarProduct[] = [
  {
    sku: 'shiftyar_vip_monthly',
    title: 'اشتراک ۱ ماهه طلایی',
    priceToman: 29000,
    durationText: '۱ ماه دسترسی کامل',
    plan: 'monthly',
    description: 'مناسب پروژه‌های کوتاه‌مدت، ثبت و چاپ کارکرد ماه جاری',
  },
  {
    sku: 'shiftyar_vip_annual',
    title: 'اشتراک ۱ ساله طلایی',
    priceToman: 89000,
    originalPriceToman: 290000,
    durationText: '۱۲ ماه دسترسی کامل',
    plan: 'annual',
    description: 'محبوب‌ترین پلن اقتصادی ویژه سرپرستان و مدیران نوبت‌کار',
  },
  {
    sku: 'shiftyar_vip_lifetime',
    title: 'لایسنس مادام‌العمر VIP',
    priceToman: 179000,
    durationText: 'دسترسی همیشگی و دائمی',
    plan: 'lifetime',
    description: 'یک‌بار پرداخت از کافه بازار برای همیشه، بدون نیاز به تمدید',
  },
];

export function getLicenseInfo(): LicenseInfo {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed: LicenseInfo = JSON.parse(saved);
      // Check expiration if not lifetime
      if (parsed.tier === 'pro' && !parsed.isLifetime && parsed.expiresAt) {
        const now = new Date().getTime();
        const exp = new Date(parsed.expiresAt).getTime();
        if (now > exp) {
          return { tier: 'free' };
        }
      }
      return parsed;
    }
  } catch (e) {
    console.error('Failed to parse license info', e);
  }
  return { tier: 'free' };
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
  plan: 'monthly' | 'annual' | 'lifetime',
  purchaseToken?: string
): LicenseInfo {
  const now = new Date();
  let expiresAt: string | undefined = undefined;
  let isLifetime = false;
  let planName = 'اشتراک ویژه کافه بازار';
  let sku = 'shiftyar_vip_monthly';

  if (plan === 'monthly') {
    const nextMonth = new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000);
    expiresAt = nextMonth.toISOString();
    planName = 'اشتراک طلایی یک‌ماهه (کافه بازار)';
    sku = 'shiftyar_vip_monthly';
  } else if (plan === 'annual') {
    const nextYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    expiresAt = nextYear.toISOString();
    planName = 'اشتراک طلایی یک‌ساله (کافه بازار)';
    sku = 'shiftyar_vip_annual';
  } else {
    isLifetime = true;
    planName = 'لایسنس مادام‌العمر VIP (کافه بازار)';
    sku = 'shiftyar_vip_lifetime';
  }

  const token = purchaseToken || `bazaar_token_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;

  const licenseData: LicenseInfo = {
    tier: 'pro',
    planName,
    sku,
    activatedAt: now.toISOString(),
    expiresAt,
    isLifetime,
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

export function activateProPlan(plan: 'monthly' | 'annual' | 'lifetime'): void {
  activateBazaarPlan(plan);
}

export function restoreBazaarPurchases(): { success: boolean; license?: LicenseInfo; message: string } {
  try {
    const archiveRaw = localStorage.getItem(BAZAAR_PURCHASES_ARCHIVE_KEY);
    if (archiveRaw) {
      const archive: LicenseInfo[] = JSON.parse(archiveRaw);
      const activePurchase = archive.find((p) => {
        if (p.tier !== 'pro') return false;
        if (p.isLifetime) return true;
        if (p.expiresAt && new Date(p.expiresAt).getTime() > Date.now()) return true;
        return false;
      });

      if (activePurchase) {
        saveLicenseInfo(activePurchase);
        return {
          success: true,
          license: activePurchase,
          message: `خرید قبلی شما با موفقیت از حساب کافه بازار بازیابی شد: «${activePurchase.planName}»`,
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
  saveLicenseInfo({ tier: 'free' });
}

