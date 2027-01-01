import { useState } from 'react';
import { fmt } from '@/lib/format';
import type { DayHour } from '@/lib/market';

const safe = (n: number | undefined) => (n != null && Number.isFinite(n) ? Math.max(0, n) : 0);

/** Committed capacity never draws taller than the hour's demand. */
const base = (h: DayHour) => Math.min(safe(h.committed), safe(h.demand));

/**
 * The market day: one column an hour. Grey is committed capacity, amber the demand
 * opened to the market, blue what clearing filled, the pale mark what plants offered.
 * Price has its own strip, so neither scale borrows the other's axis.
 */
export default function MarketDay({ hours, offeredLabel = 'Offered', marketOnly }: {
  hours: DayHour[];
  offeredLabel?: string;
  /** Set when only market capacity is known, so demand and committed MW are not shown as zero. */
  marketOnly?: boolean;
}) {
  const peak = hours.reduce((best, h, i) => (safe(h.demand) > safe(hours[best]?.demand) ? i : best), 0);
  const [picked, setPicked] = useState<number | null>(null);
  if (hours.length === 0) return null;

  const at = Math.min(picked ?? peak, hours.length - 1);
  const now = hours[at];
  const hasOffer = hours.some((h) => h.offered != null);
  const hasCleared = hours.some((h) => h.cleared != null);
  const priced = hours.some((h) => h.price != null);
  const top = Math.max(1, ...hours.map((h) => base(h) + Math.max(safe(h.market), safe(h.offered))));
  const maxPrice = Math.max(1, ...hours.map((h) => safe(h.price)));
  const pc = (n: number) => `${(n / top) * 100}%`;

  const step = hours
    .map((h, i) => {
      const y = 100 - (safe(h.price) / maxPrice) * 92;
      return `${i === 0 ? 'M' : 'L'}${i} ${y} L${i + 1} ${y}`;
    })
    .join(' ');

  const readout: [string, string, string, string?][] = [
    ...(marketOnly ? [] : [['Demand', fmt(now.demand), 'MW'], ['Committed', fmt(now.committed), 'MW', 'bg-rule-2']] as [string, string, string, string?][]),
    ['Market', fmt(now.market), 'MW', 'bg-signal'],
    ...(hasOffer ? [[offeredLabel, fmt(now.offered), 'MW', 'bg-ink'] as [string, string, string, string]] : []),
    ...(hasCleared ? [['Cleared', fmt(now.cleared), 'MW', 'bg-cool'] as [string, string, string, string]] : []),
    ...(priced ? [['Clearing price', fmt(now.price, 2), 'Rs/kWh'] as [string, string, string]] : []),
  ];

  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.querySelector('.hours')!.getBoundingClientRect();
    const i = Math.floor(((e.clientX - box.left) / box.width) * hours.length);
    setPicked(Math.max(0, Math.min(hours.length - 1, i)));
  };
  const onKey = (e: React.KeyboardEvent) => {
    const to = { ArrowRight: at + 1, ArrowUp: at + 1, ArrowLeft: at - 1, ArrowDown: at - 1, Home: 0, End: hours.length - 1 }[e.key];
    if (to == null) return;
    e.preventDefault();
    setPicked(Math.max(0, Math.min(hours.length - 1, to)));
  };

  return (
    <div>
      <dl className="readings day-readings">
        <div>
          <dt>Period</dt>
          <dd>{now.period}</dd>
        </div>
        {readout.map(([name, value, unit, swatch]) => (
          <div key={name}>
            <dt className="flex items-center gap-2">
              {swatch && <span aria-hidden className={`swatch ${swatch}`} />}
              {name}
            </dt>
            <dd>{value}<span className="unit"> {unit}</span></dd>
          </div>
        ))}
      </dl>
      <div
        className="day seam"
        role="slider"
        tabIndex={0}
        aria-label="Market day by period"
        aria-valuemin={hours[0].period}
        aria-valuemax={hours[hours.length - 1].period}
        aria-valuenow={now.period}
        aria-valuetext={`Period ${now.period}: ${readout.map(([n, v, u]) => `${n} ${v} ${u}`).join(', ')}`}
        onPointerMove={pick}
        onPointerDown={pick}
        onKeyDown={onKey}
      >
        <div className="hours">
          {hours.map((h, i) => {
            const c = base(h);
            return (
              <div key={h.period} className="day-col" data-on={i === at || undefined}>
                <div className="day-hit" />
                <div className="bar-committed" style={{ height: pc(c) }} />
                {safe(h.market) > 0 && <div className="bar-market" style={{ bottom: pc(c), height: pc(safe(h.market)) }} />}
                {safe(h.cleared) > 0 && <div className="bar-cleared" style={{ bottom: pc(c), height: pc(safe(h.cleared)) }} />}
                {h.offered != null && safe(h.offered) > 0 && <div className="mark-offer" style={{ bottom: pc(c + safe(h.offered)) }} />}
              </div>
            );
          })}
        </div>
        {priced && (
          <div className="day-price" aria-hidden>
            <svg viewBox={`0 0 ${hours.length} 100`} preserveAspectRatio="none">
              <path d={step} fill="none" stroke="var(--color-cool)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
        )}
        <div className="hours day-axis" aria-hidden>
          {hours.map((h, i) => <span key={h.period} data-on={i === at || undefined}>{h.period}</span>)}
        </div>
      </div>
    </div>
  );
}

/** Twenty-four demand fields, each standing under its own bar on a wide screen. */
export function HourInputs({ values, onChange, idPrefix }: { values: string[]; onChange: (i: number, v: string) => void; idPrefix: string }) {
  return (
    <div className="hour-inputs">
      {values.map((v, i) => (
        <div key={i}>
          <label htmlFor={`${idPrefix}-${i + 1}`}>Period {i + 1}</label>
          <input
            id={`${idPrefix}-${i + 1}`}
            type="text"
            inputMode="decimal"
            className="input"
            value={v}
            onChange={(e) => onChange(i, e.target.value)}
          />
        </div>
      ))}
    </div>
  );
}
