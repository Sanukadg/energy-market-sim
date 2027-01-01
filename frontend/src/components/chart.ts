/** Shared recharts dress: hairline grid, measured face, no dashes. */
export const TICK = { fontSize: 12, fill: 'var(--color-muted)', fontFamily: 'var(--font-outlier)' };
export const GRID = { stroke: 'var(--color-rule)', vertical: false } as const;
export const AXIS = { tick: TICK, tickLine: false, axisLine: { stroke: 'var(--color-rule)' } } as const;
export const TOOLTIP = {
  cursor: { stroke: 'var(--color-rule-2)', fill: 'var(--color-paper-3)' },
  contentStyle: {
    background: 'var(--color-paper-3)', border: '1px solid var(--color-rule-2)',
    borderRadius: 'var(--radius-pill)', color: 'var(--color-ink)', fontSize: 14,
  },
  labelStyle: { color: 'var(--color-muted)' },
  itemStyle: { color: 'var(--color-ink)' },
} as const;
