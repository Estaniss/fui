'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import type { EventExperience, Show } from '@/domain/schemas';
import { fuiRepository } from '@/data/indexedDbRepo';

type Item = { id: string; title: string; subtitle: string; city: string; startsAt: string; payment: string; price?: number; type: 'show' | 'event' };

function formatDate(value: string) { return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' }).format(new Date(value)); }

export function ExperienceCollection({ type }: { type: 'show' | 'event' }) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [period, setPeriod] = useState<'all' | 'upcoming' | 'past'>('all');
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      if (type === 'show') {
        const [shows, artists] = await Promise.all([fuiRepository.getAll('shows'), fuiRepository.getAll('artists')]);
        const mapped = shows.map((show: Show) => ({ id: show.id, title: show.title, subtitle: artists.filter((artist) => show.artistIds.includes(artist.id)).map((artist) => artist.name).join(', ') || 'Artista não informado', city: show.city, startsAt: show.startsAt, payment: show.ticket?.payment === 'free' ? 'Gratuito' : 'Ingresso pago', price: show.ticket?.amountInCents, type: 'show' as const }));
        setItems(mapped.sort((a, b) => b.startsAt.localeCompare(a.startsAt)));
      } else {
        const events = await fuiRepository.getAll('events');
        setItems(events.map((item: EventExperience) => ({ id: item.id, title: item.title, subtitle: item.kind, city: item.city, startsAt: item.startsAt, payment: item.ticket?.payment === 'free' ? 'Gratuito' : 'Ingresso pago', price: item.ticket?.amountInCents, type: 'event' as const })).sort((a, b) => b.startsAt.localeCompare(a.startsAt)));
      }
    } catch { setError('Não foi possível carregar sua coleção.'); }
    finally { setLoading(false); }
  }, [type]);
  useEffect(() => { void load(); }, [load]);
  const visibleItems = useMemo(() => {
    const now = new Date();
    return items.filter((item) => period === 'all' || (period === 'upcoming' ? new Date(item.startsAt) >= now : new Date(item.startsAt) < now));
  }, [items, period]);

  return <section className="collection-page">
    <div className="page-heading"><div><span className="eyebrow">{type === 'show' ? 'SEU ACERVO MUSICAL' : 'ALÉM DA MÚSICA'}</span><h1>{type === 'show' ? <>Meus shows<span>!</span></> : <>Eventos<span>!</span></>}</h1><p>{type === 'show' ? 'Uma coleção de noites que merecem ser lembradas.' : 'Teatro, cinema, exposições, esporte e outros momentos.'}</p></div><Link href={type === 'event' ? '/experiences/new?type=event' : '/experiences/new'} className="primary-button"><span aria-hidden="true">＋</span> Adicionar experiência</Link></div>
    <div className="collection-toolbar"><div className="planning-tabs" aria-label="Filtrar experiências"><button type="button" className={period === 'all' ? 'is-active' : ''} onClick={() => setPeriod('all')}>Todas</button><button type="button" className={period === 'upcoming' ? 'is-active' : ''} onClick={() => setPeriod('upcoming')}>Próximas</button><button type="button" className={period === 'past' ? 'is-active' : ''} onClick={() => setPeriod('past')}>Anteriores</button></div><span className="collection-count">{visibleItems.length} {visibleItems.length === 1 ? 'EXPERIÊNCIA' : 'EXPERIÊNCIAS'}</span></div>
    {loading ? <div className="experience-skeleton" aria-busy="true"><i /><i /><i /></div> : error ? <div className="collection-empty" role="alert"><h2>Algo não saiu como esperado.</h2><p>{error}</p><button className="secondary-button" onClick={() => void load()}>Tentar novamente</button></div> : visibleItems.length === 0 ? <div className="empty-collection"><div className="ticket-art" aria-hidden="true"><div className="ticket-art-top"><span>FUI!</span><span>✳</span></div><div className="ticket-art-lines"><i /><i /><i /></div><div className="ticket-art-check">✓</div></div><span className="eyebrow lime-eyebrow">O PRIMEIRO CAPÍTULO COMEÇA AQUI</span><h2>Ainda não tem história<br />por aqui.</h2><p>Registre sua primeira experiência e ganhe um ingresso digital para guardar na coleção.</p><Link className="primary-button" href={type === 'event' ? '/experiences/new?type=event' : '/experiences/new'}>＋ Registrar experiência</Link></div> : <div className="experience-grid">{visibleItems.map((item) => <Link href={`/experiences/${item.id}`} className="experience-card" key={item.id}><div className="experience-card-ticket"><div className="experience-card-brand"><strong>FUI!</strong><span>{item.type === 'show' ? 'LIVE' : 'EXPERIÊNCIA'}</span></div><div className="experience-card-art">{item.type === 'show' ? '♫' : '✳'}</div><div className="experience-card-number">TICKET / {item.id.slice(0, 7).toUpperCase()}</div></div><div className="experience-card-copy"><span className="experience-card-date">{formatDate(item.startsAt)}</span><h2>{item.title}</h2><p>{item.subtitle}</p><div className="experience-card-bottom"><span>{item.city}</span><span>{item.payment}</span></div></div><span className="experience-card-arrow" aria-hidden="true">↗</span></Link>)}</div>}
  </section>;
}
