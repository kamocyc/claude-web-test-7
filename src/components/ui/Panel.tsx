import type { ReactNode } from 'react';
import './Panel.css';

export interface PanelProps {
  readonly title?: ReactNode;
  /** 見出しの下に置く補足。 */
  readonly subtitle?: ReactNode;
  readonly action?: ReactNode;
  readonly children: ReactNode;
  readonly tone?: 'default' | 'sunken' | 'accent';
  readonly className?: string;
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  tone = 'default',
  className = '',
}: PanelProps) {
  return (
    <section className={`panel panel--${tone} ${className}`}>
      {(title || action) && (
        <header className="panel__head">
          <div className="panel__head-main">
            {title && <h2 className="panel__title">{title}</h2>}
            {subtitle && <p className="panel__subtitle">{subtitle}</p>}
          </div>
          {action && <div className="panel__action">{action}</div>}
        </header>
      )}
      {children}
    </section>
  );
}

export interface ProgressBarProps {
  /** 0〜1。 */
  readonly value: number;
  readonly label?: string;
  readonly caption?: string;
  readonly tone?: 'primary' | 'gold' | 'accent' | 'success';
  readonly size?: 'sm' | 'md';
}

export function ProgressBar({
  value,
  label,
  caption,
  tone = 'primary',
  size = 'md',
}: ProgressBarProps) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div className="progress">
      {(label || caption) && (
        <div className="progress__meta">
          {label && <span className="progress__label">{label}</span>}
          {caption && <span className="progress__caption">{caption}</span>}
        </div>
      )}
      <div
        className={`progress__track progress__track--${size}`}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={label ?? '進捗'}
      >
        <div className={`progress__fill progress__fill--${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export interface StatChipProps {
  readonly icon: string;
  readonly value: ReactNode;
  readonly label: string;
  readonly tone?: 'gold' | 'primary' | 'accent' | 'plain';
}

export function StatChip({ icon, value, label, tone = 'plain' }: StatChipProps) {
  return (
    <div className={`stat-chip stat-chip--${tone}`}>
      <span className="stat-chip__icon" aria-hidden="true">
        {icon}
      </span>
      <span className="stat-chip__body">
        <span className="stat-chip__value">{value}</span>
        <span className="stat-chip__label">{label}</span>
      </span>
    </div>
  );
}
