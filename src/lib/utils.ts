import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { nanoid } from 'nanoid';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateRoomCode(): string {
  // Generate a memorable 6-char uppercase code
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function generateParticipantId(): string {
  return `p_${nanoid(12)}`;
}

export function formatCrores(amount: number): string {
  if (amount === 0) return '0 Cr';
  if (amount < 1) return `${(amount * 100).toFixed(0)}L`;
  return `${amount % 1 === 0 ? amount.toFixed(0) : amount.toFixed(1)} Cr`;
}

export function formatCroresFull(amount: number): string {
  if (amount < 1) return `₹${(amount * 10).toFixed(1)}M`;
  return `₹${amount}Cr`;
}

export function getRoomUrl(code: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || window.location.origin;
  return `${baseUrl}/room/${code}`;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
}

export function colorWithOpacity(hex: string, opacity: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity})`;
}

export function getContrastColor(hex: string): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#ffffff';
  const luminance = (0.299 * rgb.r + 0.587 * rgb.g + 0.114 * rgb.b) / 255;
  return luminance > 0.5 ? '#000000' : '#ffffff';
}

export function getPlayerRoleColor(role: string): string {
  switch (role) {
    case 'Batsman': return '#3B82F6';
    case 'Bowler': return '#EF4444';
    case 'All-Rounder': return '#10B981';
    case 'Wicket-Keeper': return '#F59E0B';
    default: return '#6B7280';
  }
}

export function getPlayerRoleIcon(role: string): string {
  switch (role) {
    case 'Batsman': return '🏏';
    case 'Bowler': return '⚡';
    case 'All-Rounder': return '⭐';
    case 'Wicket-Keeper': return '🧤';
    default: return '👤';
  }
}

export function getCountryFlag(country: string): string {
  const flags: Record<string, string> = {
    Pakistan: '🇵🇰',
    India: '🇮🇳',
    England: '🏴󠁧󠁢󠁥󠁮󠁧󠁿',
    Australia: '🇦🇺',
    'South Africa': '🇿🇦',
    'West Indies': '🏏',
    'New Zealand': '🇳🇿',
    Bangladesh: '🇧🇩',
    Afghanistan: '🇦🇫',
    'Sri Lanka': '🇱🇰',
    Zimbabwe: '🇿🇼',
    Ireland: '🇮🇪',
  };
  return flags[country] || '🌍';
}

export function getTimerColor(remaining: number, total: number): string {
  const pct = remaining / total;
  if (pct > 0.5) return '#10B981';
  if (pct > 0.25) return '#F59E0B';
  return '#EF4444';
}

export function parsePlayerRole(roleStr: string): import('@/types').PlayerRole {
  const normalized = roleStr?.trim().toLowerCase() || '';
  if (normalized.includes('wicket') || normalized.includes('wk')) return 'Wicket-Keeper';
  if (normalized.includes('all') || normalized.includes('ar')) return 'All-Rounder';
  if (normalized.includes('bowl')) return 'Bowler';
  if (normalized.includes('bat')) return 'Batsman';
  return 'Unknown';
}

export function parsePriceToCrores(priceStr: string | number): number {
  if (typeof priceStr === 'number') return priceStr;
  const s = priceStr.toString().replace(/[₹,\s]/g, '').toLowerCase();
  if (s.endsWith('cr')) return parseFloat(s);
  if (s.endsWith('l') || s.endsWith('lakh')) return parseFloat(s) / 100;
  return parseFloat(s) || 0.5;
}

export function debounce<T extends (...args: unknown[]) => unknown>(fn: T, ms: number): T {
  let timer: NodeJS.Timeout;
  return ((...args: unknown[]) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  }) as T;
}

export function timeAgo(dateStr: string): string {
  const now = Date.now();
  const then = new Date(dateStr).getTime();
  const diff = Math.floor((now - then) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function exportToCSV(data: Record<string, unknown>[], filename: string): void {
  if (data.length === 0) return;
  const headers = Object.keys(data[0]);
  const rows = data.map(row => headers.map(h => JSON.stringify(row[h] ?? '')).join(','));
  const csv = [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportToJSON(data: unknown, filename: string): void {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
