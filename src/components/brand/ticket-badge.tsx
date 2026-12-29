export function TicketBadge({ label, tone = 'brand' }: { label: string; tone?: 'brand' | 'accent' }) {
  return <span className={`ticket-badge ticket-badge-${tone}`}><span aria-hidden="true">✳</span>{label}</span>;
}
