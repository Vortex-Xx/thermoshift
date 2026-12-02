import type { RiskLevel } from '../engine/types';

export function formatBdt(amount: number): string {
  if (amount >= 1_000_000) {
    return `৳${(amount / 1_000_000).toFixed(2)}M`;
  }
  if (amount >= 1_000) {
    return `৳${Math.round(amount / 1_000)}k`;
  }
  return `৳${amount}`;
}

export function formatBdtFull(amount: number): string {
  return `৳${amount.toLocaleString('en-US')}`;
}

export function formatHour(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  return `${h.toString().padStart(2, '0')}:00`;
}

export function getRiskColor(risk: RiskLevel): string {
  switch (risk) {
    case 'safe':
      return '#22D3A6';
    case 'caution':
      return '#FBBF24';
    case 'danger':
      return '#EF4444';
  }
}

export function getRiskLabel(risk: RiskLevel): string {
  switch (risk) {
    case 'safe':
      return 'SAFE';
    case 'caution':
      return 'CAUTION';
    case 'danger':
      return 'DANGER';
  }
}
