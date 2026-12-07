const NEW_BADGE_MS = 15 * 24 * 60 * 60 * 1000;

export interface ProductBadge {
  label: string;
  bg: string;
}

export interface ProductBadgeOptions {
  isPopular?: boolean;
  isComingSoon?: boolean;
  isOnlineExclusive?: boolean;
  goLiveDate?: string | null;
  createdAt?: string;
}

function isNewProduct(
  goLiveDate: string | null | undefined,
  createdAt: string | undefined,
  isComingSoon: boolean,
): boolean {
  if (isComingSoon) return false;
  const referenceDate = goLiveDate || createdAt;
  if (!referenceDate) return false;
  const refTime = new Date(referenceDate).getTime();
  if (isNaN(refTime)) return false;
  const ageMs = Date.now() - refTime;
  return ageMs >= 0 && ageMs <= NEW_BADGE_MS;
}

export function getProductBadges(opts: ProductBadgeOptions): ProductBadge[] {
  const {
    isPopular = false,
    isComingSoon = false,
    isOnlineExclusive = false,
    goLiveDate,
    createdAt,
  } = opts;

  const badges: ProductBadge[] = [];

  if (isNewProduct(goLiveDate, createdAt, isComingSoon)) {
    badges.push({ label: 'NEW!', bg: '#e13e00' });
  }

  if (isOnlineExclusive) {
    badges.push({ label: 'Online Exclusive', bg: '#eab308' });
  }

  if (isPopular && !isComingSoon) {
    badges.push({ label: 'Best Seller', bg: '#e13e00' });
  }

  return badges;
}
