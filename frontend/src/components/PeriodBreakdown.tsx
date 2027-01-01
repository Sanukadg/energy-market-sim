import type { DailyReportRow } from '../types';
import { PanelHead } from '@/components/console';
import { fmt, NONE, profitPct } from '@/lib/format';

/** A plant's day, period by period, with its totals on the foot of the same table. */
export default function PeriodBreakdown({ title, rows, totals }: { title: string; rows: DailyReportRow[]; totals: [string, string][] }) {
  return (
    <section className="panel">
      <PanelHead
        title={title}
        hint={<>Absolute Profit = Revenue (at MCP) − Energy Cost<br />Margin = Profit ÷ Revenue</>}
      />
      <div className="overflow-x-auto">
        <table className="ledger pin">
          <thead>
            <tr>
              <th>Period</th><th className="n">MW</th><th className="n">Bid Rate</th><th className="n">MCP</th>
              <th className="n">Revenue (MCP), Rs</th><th className="n">Absolute Profit, Rs</th><th className="n">Margin %</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const pct = profitPct(r.profit2, r.price2);
              const dispatched = r.acceptedCapacityMW > 0;
              return (
                <tr key={r.period} className={dispatched ? undefined : 'off'}>
                  <td className="m">{r.period}</td>
                  <td className="n">{dispatched ? r.acceptedCapacityMW : NONE}</td>
                  <td className="n text-dim">{r.acceptedRatePerKwh ?? NONE}</td>
                  <td className="n">{dispatched ? r.marketClearingPrice : NONE}</td>
                  <td className="n">{fmt(r.price2)}</td>
                  <td className="n">{fmt(r.profit2)}</td>
                  <td className="n">{pct ? `${pct}%` : NONE}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <dl className="readings">
        {totals.map(([name, value]) => (
          <div key={name}><dt>{name}</dt><dd className="text-base!">{value}</dd></div>
        ))}
      </dl>
    </section>
  );
}
