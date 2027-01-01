import type { ReactNode } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export function PageHead({ title, children, actions }: { title: ReactNode; children?: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1>{title}</h1>
        {children && <div className="mt-2 text-dim">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap items-end gap-2">{actions}</div>}
    </div>
  );
}

export function PanelHead({ title, hint, children }: { title: ReactNode; hint?: ReactNode; children?: ReactNode }) {
  return (
    <div className="panel-head">
      <div className="min-w-0">
        <h2>{title}</h2>
        {hint && <div className="hint mt-1.5 max-w-[70ch]">{hint}</div>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}

export function Reading({ label, unit, lead, className, children }: {
  label: string; unit?: string; lead?: boolean; className?: string; children: ReactNode;
}) {
  return (
    <div className={lead ? 'lead-figure' : undefined}>
      <dt>{label}</dt>
      <dd className={className}>{children}{unit && <span className="unit"> {unit}</span>}</dd>
    </div>
  );
}

export function Notice({ ok, title, children, className }: { ok?: boolean; title?: string; children?: ReactNode; className?: string }) {
  return (
    <div role={ok === false ? 'alert' : 'status'} className={cn('notice', ok === true && 'notice-ok', ok === false && 'notice-bad', className)}>
      {ok === true && <CheckCircle2 aria-hidden />}
      {ok === false && <AlertCircle aria-hidden />}
      {title && <strong className="font-medium">{title}</strong>}
      {children && <span className="min-w-0 text-ink-2">{children}</span>}
    </div>
  );
}

export function Empty({ figure, title, children }: { figure: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <div className="figure-box">{figure}</div>
      <div className="grid gap-3">
        <h2>{title}</h2>
        {children && <div className="max-w-[48ch] text-dim">{children}</div>}
      </div>
    </div>
  );
}

export function Loading({ label = 'Loading' }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="panel">
      <div className="panel-body grid gap-4">
        <div className="skeleton h-5 w-48" />
        <div className="skeleton h-52 w-full" />
        <div className="skeleton h-5 w-full" />
        <div className="skeleton h-5 w-2/3" />
      </div>
    </div>
  );
}
