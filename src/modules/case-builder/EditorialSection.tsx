import type { ReactNode } from 'react';

interface Props {
  id?: string;
  title: string;
  optionalLabel?: string;
  badge?: ReactNode;
  action?: ReactNode;
  culmination?: boolean;
  first?: boolean;
  children: ReactNode;
}

export function EditorialSection({
  id,
  title,
  optionalLabel,
  badge,
  action,
  culmination = false,
  first = false,
  children
}: Props) {
  const cls = [
    'ed-section',
    first ? 'is-first' : '',
    culmination ? 'is-culmination' : ''
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <section id={id} className={cls}>
      <div className="ed-anchor">
        <h2 className="ed-section-title">{title}</h2>
        {optionalLabel && <span className="ed-optional">({optionalLabel})</span>}
        {badge && <div className="ed-anchor-badge">{badge}</div>}
        {action && <div className="ed-anchor-action">{action}</div>}
      </div>
      <div className="ed-content">{children}</div>
    </section>
  );
}
