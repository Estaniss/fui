'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { EventExperience, Goal, Show } from '@/domain/schemas';
import { fuiRepository } from '@/data/indexedDbRepo';

type AgendaItem = { id: string; title: string; category: string; location: string; startsAt: string; href: string; type: 'show' | 'event' | 'goal' };
const dateLabel = (value: string) => new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(value));
const shortDate = (value: string) => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short' }).format(new Date(`${value.slice(0, 10)}T12:00:00`));

export function AgendaView() {
  const [items, setItems] = useState<AgendaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showPast, setShowPast] = useState(false);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const [shows, events, goals, artists, venues] = await Promise.all([fuiRepository.getAll('shows'), fuiRepository.getAll('events'), fuiRepository.getAll('goals'), fuiRepository.getAll('artists'), fuiRepository.getAll('venues')]);
      const artistById = new Map(artists.map((artist) => [artist.id, artist.name]));
      const venueById = new Map(venues.map((venue) => [venue.id, venue.name]));
      const experienceItems: AgendaItem[] = [
        ...shows.map((show: Show) => ({ id: `show-${show.id}`, title: show.title, category: show.artistIds.map((id) => artistById.get(id)).filter(Boolean).join(', ') || 'Show', location: [venueById.get(show.venueId), show.city].filter(Boolean).join(' · '), startsAt: show.startsAt, href: `/experiences/${show.id}`, type: 'show' as const })),
        ...events.map((event: EventExperience) => ({ id: `event-${event.id}`, title: event.title, category: event.kind, location: [event.venueId ? venueById.get(event.venueId) : '', event.city].filter(Boolean).join(' · '), startsAt: event.startsAt, href: `/experiences/${event.id}`, type: 'event' as const })),
      ];
      const goalItems: AgendaItem[] = goals.filter((goal: Goal) => !goal.achieved && goal.when).map((goal) => ({ id: `goal-${goal.id}`, title: goal.name, category: 'Meta', location: 'Data planejada', startsAt: `${goal.when}T12:00:00`, href: '/goals', type: 'goal' }));
      setItems([...experienceItems, ...goalItems].sort((a, b) => a.startsAt.localeCompare(b.startsAt)));
    } catch { setError('Não foi possível carregar sua agenda.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const today = useMemo(() => { const date = new Date(); date.setHours(0, 0, 0, 0); return date; }, []);
  const filtered = items.filter((item) => showPast ? new Date(item.startsAt) < today : new Date(item.startsAt) >= today);
  const grouped = filtered.reduce<Array<{ key: string; label: string; items: AgendaItem[] }>>((groups, item) => {
    const key = item.startsAt.slice(0, 10);
    const group = groups.find((entry) => entry.key === key);
    if (group) group.items.push(item); else groups.push({ key, label: dateLabel(item.startsAt), items: [item] });
    return groups;
  }, []);

  return <section className="planning-page agenda-page">
    <header className="planning-heading"><div><span className="eyebrow">FUI! · SEU PRÓXIMO CAPÍTULO</span><h1>Agenda<span>!</span></h1><p>Shows, eventos e metas organizados em uma só linha do tempo.</p></div><Link href="/experiences/new" className="primary-button">＋ Registrar experiência</Link></header>
    <div className="agenda-overview"><div><span>PRÓXIMOS COMPROMISSOS</span><strong>{items.filter((item) => new Date(item.startsAt) >= today).length}</strong></div><div><span>METAS COM DATA</span><strong>{items.filter((item) => item.type === 'goal' && new Date(item.startsAt) >= today).length}</strong></div><div className="agenda-overview-note">Tudo fica salvo localmente neste dispositivo. Registre uma experiência para ela aparecer aqui.</div></div>
    <div className="planning-toolbar"><div className="planning-tabs" aria-label="Período da agenda"><button type="button" className={!showPast ? 'is-active' : ''} onClick={() => setShowPast(false)}>A seguir</button><button type="button" className={showPast ? 'is-active' : ''} onClick={() => setShowPast(true)}>Anteriores</button></div><span>{filtered.length} {filtered.length === 1 ? 'ITEM' : 'ITENS'}</span></div>
    {error && <p className="planning-error" role="alert">{error} <button type="button" onClick={() => void load()}>Tentar novamente</button></p>}
    {loading ? <div className="planning-loading" aria-busy="true">Organizando sua agenda…</div> : grouped.length === 0 ? <div className="planning-empty"><span aria-hidden="true">◷</span><h2>{showPast ? 'Nenhuma experiência anterior registrada.' : 'Sua próxima história ainda não tem data.'}</h2><p>{showPast ? 'Quando registrar shows e eventos, eles aparecem aqui em ordem cronológica.' : 'Registre shows e eventos ou adicione metas com uma data para acompanhar o que vem pela frente.'}</p><div className="planning-empty-actions"><Link className="primary-button" href="/experiences/new">＋ Registrar experiência</Link><Link className="secondary-button" href="/goals">Ver minhas metas</Link></div></div> : <div className="agenda-timeline">{grouped.map((group) => <section className="agenda-day" key={group.key}><div className="agenda-day-date"><strong>{shortDate(group.key)}</strong><span>{group.label}</span></div><div className="agenda-day-items">{group.items.map((item) => <Link className={`agenda-entry agenda-${item.type}`} href={item.href} key={item.id}><span className="agenda-entry-mark" aria-hidden="true">{item.type === 'show' ? '♫' : item.type === 'event' ? '✳' : '◎'}</span><span className="agenda-entry-copy"><strong>{item.title}</strong><small>{item.category}{item.location ? ` · ${item.location}` : ''}</small></span><span className="agenda-entry-type">{item.type === 'show' ? 'SHOW' : item.type === 'event' ? 'EVENTO' : 'META'}</span><span className="agenda-entry-arrow" aria-hidden="true">↗</span></Link>)}</div></section>)}</div>}
  </section>;
}
