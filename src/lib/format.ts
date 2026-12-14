import type { AppTimestamp, Language, LocalizedText } from '../types/models';

export function getLocalized(text: LocalizedText | undefined | null, lang: Language): string {
  if (!text) return '';
  if (lang === 'my' && text.my && text.my.trim().length > 0) {
    return text.my;
  }
  return text.en || text.my || '';
}

export function formatMMK(price: number | undefined | null, lang: Language = 'en'): string {
  const safe = typeof price === 'number' && Number.isFinite(price) ? Math.max(0, Math.round(price)) : 0;
  const formatted = safe.toLocaleString('en-US');
  return lang === 'my' ? `${formatted} MMK (ကျပ်)` : `${formatted} MMK`;
}

export function formatCompactMMK(price: number | undefined | null): string {
  const safe = typeof price === 'number' && Number.isFinite(price) ? Math.max(0, Math.round(price)) : 0;
  return `${safe.toLocaleString('en-US')} MMK`;
}

export function slugify(input: string, maxLen = 80): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, maxLen) || `item-${Date.now()}`;
}

export function clampText(value: string, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

export function generateInquiryReference(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `XT-${yy}${mm}${dd}-${suffix}`;
}

export function generateJobApplicationReference(): string {
  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `XT-JOB-${yy}${mm}${dd}-${suffix}`;
}

export function isValidPhone(phone: string): boolean {
  const trimmed = phone.trim();
  return trimmed.length >= 6 && trimmed.length <= 30 && /^[0-9+\-\s()]+$/.test(trimmed);
}

export function isValidOptionalEmail(email: string): boolean {
  const trimmed = email.trim();
  if (!trimmed) return true;
  return trimmed.length <= 160 && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmed);
}

export function isSafeUrlOrPath(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  return /^(\/|https:\/\/|viber:\/\/|mailto:|tel:)/.test(trimmed);
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function toTimestampMillis(ts: AppTimestamp | undefined): number {
  if (ts === null || ts === undefined) return 0;
  if (typeof ts === 'number') return Number.isFinite(ts) ? ts : 0;
  if (typeof ts === 'string') {
    const parsed = Date.parse(ts);
    return Number.isNaN(parsed) ? 0 : parsed;
  }
  if (typeof ts === 'object') {
    if (typeof ts.toMillis === 'function') return ts.toMillis();
    if (typeof ts.toDate === 'function') return ts.toDate().getTime();
    if (typeof ts.seconds === 'number') return ts.seconds * 1000;
  }
  return 0;
}

export function formatTimestamp(ts: AppTimestamp | undefined, lang: Language): string {
  const ms = toTimestampMillis(ts);
  if (!ms) return '—';
  const date = new Date(ms);
  return date.toLocaleDateString(lang === 'my' ? 'my-MM' : 'en-GB', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function escapeCsvCell(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
