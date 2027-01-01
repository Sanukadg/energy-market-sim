export const NONE = '-';

export function fmt(n: number | undefined | null, decimals = 0) {
  if (n == null) return NONE;
  return n.toLocaleString('en-LK', { maximumFractionDigits: decimals });
}

export function profitPct(profit: number | undefined | null, revenue: number | undefined | null) {
  if (!revenue || !profit) return null;
  return ((profit / revenue) * 100).toFixed(1);
}

export function formatCountdown(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

const LABELS: Record<string, string> = {
  LNG: 'LNG', BESS: 'BESS',
  MARGINAL_COST: 'Marginal cost', MARKUP: 'Cost + 15% markup',
  HISTORICAL: 'Historical rate', STRATEGIC: 'Strategic (10% shade)',
};

/** FURNACE_OIL reads as "Furnace oil"; the value sent to the API never changes. */
export function label(value: string | undefined | null) {
  if (!value) return NONE;
  return LABELS[value] ?? value.charAt(0) + value.slice(1).toLowerCase().replace(/_/g, ' ');
}
