import type { ShopCategory } from '../types/shopon';

export const BLUEPRINT_LIMITS = {
  idRegex: /^[a-zA-Z0-9_-]+$/,
  handleRegex: /^[a-zA-Z0-9_]+$/,
  idMax: 128,
  handleMin: 2,
  handleMax: 32,
  displayNameMax: 80,
  titleMin: 2,
  titleMax: 120,
  descriptionMax: 600,
  messageMax: 280,
  addressMax: 240,
  phoneMax: 32,
  imageUrlMax: 400,
} as const;

export const SHOP_CATEGORIES: ShopCategory[] = [
  'Trading Cards',
  'Sneakers',
  'Electronics',
  'Fashion',
  'Watches',
  'Collectibles',
];

export function sanitizeHandle(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, BLUEPRINT_LIMITS.handleMax);

  if (cleaned.length < BLUEPRINT_LIMITS.handleMin) {
    return 'shopon_member';
  }
  return cleaned;
}

export function sanitizeId(raw: string): string {
  const cleaned = raw
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .slice(0, BLUEPRINT_LIMITS.idMax);
  return cleaned || `id_${Date.now()}`;
}

export function clampText(raw: string, maxLen: number): string {
  return raw.trim().slice(0, maxLen);
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function generateDocId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return sanitizeId(`${prefix}_${Date.now()}_${rand}`);
}
