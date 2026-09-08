export type LicenseTier = 'free' | 'pro';

export interface LicenseInfo {
  tier: LicenseTier;
  planName?: string;
  activatedAt?: string;
  expiresAt?: string;
  isLifetime?: boolean;
}

const STORAGE_KEY = 'shiftyar_license_info_v1';

export const FREE_LIMITS = {
  maxWorkshops: 1,
  maxStaff: 3,
  maxMonthlyOverrides: 3,
  canExportOfficialA4: false,
  canExportFullBackup: false,
};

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

export function activateProPlan(plan: 'monthly' | 'annual' | 'lifetime'): void {
  const now = new Date();
  let expiresAt: string | undefined = undefined;
  let isLifetime = false;
  let planName = 'اشتراک ویژه کارگاه';

  if (plan === 'monthly') {
    const nextMonth = new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000);
    expiresAt = nextMonth.toISOString();
    planName = 'اشتراک طلایی یک‌ماهه';
  } else if (plan === 'annual') {
    const nextYear = new Date(now.getTime() + 365 * 24 * 60 * 60 * 1000);
    expiresAt = nextYear.toISOString();
    planName = 'اشتراک طلایی یک‌ساله';
  } else {
    isLifetime = true;
    planName = 'لایسنس مادام‌العمر VIP';
  }

  saveLicenseInfo({
    tier: 'pro',
    planName,
    activatedAt: now.toISOString(),
    expiresAt,
    isLifetime,
  });
}

export function resetToFreePlan(): void {
  saveLicenseInfo({ tier: 'free' });
}
