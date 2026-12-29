'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { EventExperience, Show } from '@/domain/schemas';
import { fuiRepository } from '@/data/indexedDbRepo';
import { ExperienceGallery } from '@/components/gallery/experience-gallery';

export function ExperienceDetail({ id }: { id: string }) {
  const router = useRouter();
  const [show, setShow] = useState<Show>();
  const [event, setEvent] = useState<EventExperience>();
  const [artist, setArtist] = useState('');
  const [venue, setVenue] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void (async () => {
      const foundShow = await fuiRepository.get('shows', id);
      const foundEvent = foundShow ? undefined : await fuiRepository.get('events', id);
      if (!active) return;
      if (foundShow) {
        setShow(foundShow);
        const [artists, foundVenue] = await Promise.all([fuiRepository.getAll('artists'), fuiRepository.get('venues', foundShow.venueId)]);
        if (!active) return;
        setArtist(artists.filter((item) => foundShow.artistIds.includes(item.id)).map((item) => item.name).join(', '));
        setVenue(foundVenue?.name ?? 'Local não informado');
      } else if (foundEvent) {
        setEvent(foundEvent);
        if (foundEvent.venueId) { const foundVenue = await fuiRepository.get('venues', foundEvent.venueId); if (active) setVenue(foundVenue?.name ?? ''); }
      } else setError('Experiência não encontrada.');
      setLoading(false);
    })().catch(() => { if (active) { setError('Não foi possível abrir essa experiência.'); setLoading(false); } });
    return () => { active = false; };
  }, [id]);

  async function remove() {
    if (!window.confirm('Excluir esta experiência da sua coleção?')) return;
    if (show) await fuiRepository.delete('shows', id); else await fuiRepository.delete('events', id);
    router.push(show ? '/shows' : '/events'); router.refresh();
  }
  if (loading) return <div className="experience-loading" role="status">Abrindo sua lembrança…</div>;
  const item = show ?? event;
  if (!item) return <section className="collection-empty"><h1>Não encontramos essa experiência.</h1><p>{error}</p><Link href="/shows" className="secondary-button">Voltar para a coleção</Link></section>;
  const date = new Date(item.startsAt);
  const payment = item.ticket?.payment === 'free' ? 'Ingresso gratuito' : 'Ingresso pago';
  return <section className="experience-detail-page"><Link href={show ? '/shows' : '/events'} className="back-link">← Voltar para a coleção</Link><div className="detail-layout"><article className="detail-ticket"><div className="detail-ticket-head"><strong>FUI!</strong><span>INGRESSO COLECIONÁVEL</span></div><div className="detail-ticket-center"><span>{show ? 'SHOW AO VIVO' : 'EXPERIÊNCIA'}</span><h1>{item.title}</h1><p>{show ? artist : event?.kind.toUpperCase()}</p></div><div className="detail-ticket-data"><div><small>DATA</small><strong>{date.toLocaleDateString('pt-BR')}</strong></div><div><small>CIDADE</small><strong>{item.city}</strong></div><div><small>ACESSO</small><strong>{payment}</strong></div></div><div className="detail-ticket-foot"><span>FUI! MEMORY COLLECTION</span><span>#{id.slice(0, 8).toUpperCase()}</span></div></article><div className="detail-copy"><span className="eyebrow">SUA MEMÓRIA, SEU INGRESSO</span><h2>{item.title}</h2><p className="detail-subtitle">{show ? artist : event?.kind} {venue ? `· ${venue}` : ''}</p><dl className="detail-list"><div><dt>Data e horário</dt><dd>{date.toLocaleString('pt-BR', { dateStyle: 'long', timeStyle: 'short' })}</dd></div><div><dt>Local</dt><dd>{venue || 'Não informado'} · {item.city}</dd></div><div><dt>Ingresso</dt><dd>{payment}{item.ticket?.amountInCents ? ` · R$ ${(item.ticket.amountInCents / 100).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}` : ''}</dd></div>{item.ticket?.sector && <div><dt>Setor</dt><dd>{item.ticket.sector}</dd></div>}{show && show.genres.length > 0 && <div><dt>Gêneros</dt><dd>{show.genres.join(', ')}</dd></div>}{item.personalNotes && <div><dt>Memórias</dt><dd>{item.personalNotes}</dd></div>}</dl><div className="detail-actions"><Link className="primary-button" href={`/experiences/${id}/edit`}>Editar experiência ↗</Link><button className="danger-button" onClick={() => void remove()}>Excluir experiência</button></div></div></div><ExperienceGallery id={id} /></section>;
}
