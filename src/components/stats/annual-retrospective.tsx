'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { fuiRepository } from '@/data/indexedDbRepo';
import type { Artist, EventExperience, Goal, RetrospectiveConfig, Show } from '@/domain/schemas';
import { calculateAnnualStatistics, formatCurrencyFromCents } from '@/domain/statistics';
import { downloadStory, renderStoryPng } from '@/media/storyExporter';

const defaultConfig = (year: number): RetrospectiveConfig => ({
  id: `retrospective-${year}`, year, coverFit: 'cover', coverFocus: 'center',
  showMonthlyChart: true, showAverageRating: true, showFavoriteGenre: true,
  showSpending: true, showArtists: true, showCities: true, showGoals: true,
  title: `Seu ${year}`, intro: 'Uma coleção de lugares, encontros e histórias que merecem ser lembradas.',
  updatedAt: new Date().toISOString(),
});

export function AnnualRetrospective({ year }: { year: number }) {
  const [shows, setShows] = useState<Show[]>([]);
  const [events, setEvents] = useState<EventExperience[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [artists, setArtists] = useState<Artist[]>([]);
  const [config, setConfig] = useState<RetrospectiveConfig>(() => defaultConfig(year));
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      fuiRepository.getAll('shows'), fuiRepository.getAll('events'),
      fuiRepository.getAll('goals'), fuiRepository.getAll('artists'),
      fuiRepository.get('retrospectiveConfigs', `retrospective-${year}`),
    ]).then(([showItems, eventItems, goalItems, artistItems, savedConfig]) => {
      if (!active) return;
      setShows(showItems); setEvents(eventItems); setGoals(goalItems); setArtists(artistItems);
      setConfig(savedConfig ? { ...defaultConfig(year), ...savedConfig } : defaultConfig(year));
    }).catch(() => { if (active) setError('Não foi possível montar sua retrospectiva.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [year]);

  const stats = useMemo(() => calculateAnnualStatistics(year, shows, events, goals), [year, shows, events, goals]);
  const topGenre = stats.genres[0]?.value;
  const topCity = stats.cities[0]?.value;
  const topMoment = stats.highlights[0];
  const artistNames = useMemo(() => new Map(artists.map((artist) => [artist.id, artist.name])), [artists]);
  const topArtists = stats.artists.slice(0, 3).map((item) => ({ name: artistNames.get(item.value) ?? 'Artista não encontrado', count: item.count }));

  async function exportImage() {
    setExporting(true); setMessage(''); setError('');
    try {
      const metrics = [
        ...(config.showAverageRating ? [{ label: 'AVALIAÇÃO MÉDIA', value: stats.averageRating === null ? '—' : `${stats.averageRating}/5` }] : []),
        ...(config.showFavoriteGenre ? [{ label: 'GÊNERO EM DESTAQUE', value: topGenre ?? '—' }] : []),
        ...(config.showCities ? [{ label: 'CIDADE MAIS VISITADA', value: topCity ?? '—' }] : []),
        ...(config.showSpending ? [{ label: 'INGRESSOS PAGOS', value: String(stats.paidTickets) }] : []),
      ];
      const blob = await renderStoryPng({ background: '#100b19', draw: (context) => {
        const width = 1080;
        context.fillStyle = '#b8ff2e'; context.font = '800 34px Arial'; context.fillText('FUI!', 82, 112);
        context.fillStyle = '#a69bb8'; context.font = '700 20px Arial'; context.fillText('SUA RETROSPECTIVA', 82, 178);
        context.fillStyle = '#ffffff'; context.font = '800 112px Arial'; context.fillText(String(year), 78, 310);
        context.fillStyle = '#b8ff2e'; context.fillRect(82, 354, 110, 7);
        context.fillStyle = '#ffffff'; context.font = '700 50px Arial'; context.fillText(`${stats.totalExperiences} experiências`, 82, 485);
        context.fillStyle = '#a69bb8'; context.font = '30px Arial'; context.fillText(`${stats.shows} shows · ${stats.events} outros eventos`, 82, 540);
        metrics.slice(0, 4).forEach((metric, index) => {
          const y = 690 + index * 190;
          context.strokeStyle = '#44345f'; context.lineWidth = 2; context.beginPath(); context.moveTo(82, y - 54); context.lineTo(width - 82, y - 54); context.stroke();
          context.fillStyle = '#a69bb8'; context.font = '700 20px Arial'; context.fillText(metric.label, 82, y);
          context.fillStyle = '#ffffff'; context.font = '700 42px Arial'; context.fillText(metric.value.slice(0, 28), 82, y + 58);
        });
        context.strokeStyle = '#44345f'; context.beginPath(); context.moveTo(82, 1435); context.lineTo(width - 82, 1435); context.stroke();
        context.fillStyle = '#b8ff2e'; context.font = '700 22px Arial'; context.fillText('O QUE FICOU COM VOCÊ', 82, 1500);
        context.fillStyle = '#ffffff'; context.font = '700 35px Arial'; context.fillText(topMoment?.title.slice(0, 34) ?? 'Toda experiência conta.', 82, 1570);
        context.fillStyle = '#a69bb8'; context.font = '25px Arial'; context.fillText(topMoment ? new Date(topMoment.date).toLocaleDateString('pt-BR') : 'Guarde seus próximos momentos.', 82, 1620);
        context.fillStyle = '#ffffff'; context.font = '700 25px Arial'; context.fillText('fui! · colecione o que faz você vibrar', 82, 1815);
      } });
      const result = await downloadStory(blob, `fui-retrospectiva-${year}.png`);
      setMessage(result === 'share' ? 'Retrospectiva pronta para compartilhar.' : result === 'download' ? 'Imagem da retrospectiva baixada.' : 'Exportação cancelada.');
    } catch { setError('Não foi possível exportar a imagem. Tente novamente.'); }
    finally { setExporting(false); }
  }

  return <section className="retrospective-page">
    <Link href="/stats" className="back-link">← Voltar para estatísticas</Link>
    <div className="retrospective-hero"><div><span className="eyebrow">FUI! · MEMÓRIAS EM NÚMEROS</span><h1>{config.title || `Seu ${year}`}<br /><span>foi assim.</span></h1><p>{config.intro || 'Uma coleção de lugares, encontros e histórias que merecem ser lembradas.'}</p><button type="button" className="primary-button" onClick={exportImage} disabled={loading || exporting}>{exporting ? 'Preparando imagem…' : 'Exportar retrospectiva'} <span>↗</span></button></div><div className="retrospective-ticket" aria-label={`${stats.totalExperiences} experiências em ${year}`}><span>FUI! / YEARBOOK</span><strong>{year}</strong><i /><b>{stats.totalExperiences}</b><small>EXPERIÊNCIAS</small><span className="retrospective-ticket-foot">MEMÓRIAS QUE FICAM</span></div></div>
    {error && <p className="stats-error" role="alert">{error}</p>}{message && <p className="stats-success" role="status">{message}</p>}
    {loading ? <div className="stats-loading" role="status">Reunindo os momentos do ano…</div> : <>
      <div className="retrospective-number-grid"><article><span>EXPERIÊNCIAS</span><strong>{stats.totalExperiences}</strong><small>{stats.shows} shows e {stats.events} eventos</small></article>{config.showAverageRating && <article><span>AVALIAÇÃO MÉDIA</span><strong>{stats.averageRating === null ? '—' : `${stats.averageRating}/5`}</strong><small>Com base nas suas avaliações</small></article>}{config.showSpending && <article><span>INVESTIMENTO EM INGRESSOS</span><strong>{formatCurrencyFromCents(stats.totalSpentInCents)}</strong><small>{stats.paidTickets} ingressos pagos</small></article>}</div>
      {config.showMonthlyChart && <section className="retrospective-story-section"><span className="eyebrow">SEU ANO EM MOVIMENTO</span><h2>Um mês de cada vez.</h2><div className="retrospective-month-list">{stats.monthly.map((item) => <div key={item.month}><span>{item.label}</span><i><b style={{ width: `${stats.totalExperiences ? (item.count / Math.max(1, ...stats.monthly.map((month) => month.count))) * 100 : 0}%` }} /></i><strong>{item.count}</strong></div>)}</div></section>}
      <div className="retrospective-highlights-grid">{config.showFavoriteGenre && <section><span className="eyebrow">SEU UNIVERSO</span><h2>{topGenre ?? 'Novas descobertas'}</h2><p>{topGenre ? 'Foi o gênero que mais apareceu nas suas experiências.' : 'Seus gêneros favoritos vão aparecer conforme sua coleção crescer.'}</p></section>}{config.showCities && <section><span className="eyebrow">ONDE ACONTECEU</span><h2>{topCity ?? 'O mundo está aberto'}</h2><p>{topCity ? 'A cidade que mais recebeu seus momentos neste ano.' : 'Registre a cidade para mapear suas experiências.'}</p></section>}</div>
      {config.showArtists && <section className="retrospective-story-section"><span className="eyebrow">TRILHA SONORA DO SEU ANO</span><h2>Artistas que voltaram à sua história.</h2>{topArtists.length ? <ol className="stats-ranking-list">{topArtists.map((artist) => <li key={artist.name}><span className="stats-ranking-name">{artist.name}</span><strong>{artist.count} {artist.count === 1 ? 'show' : 'shows'}</strong></li>)}</ol> : <p className="stats-empty-copy">Seus artistas mais vistos aparecerão aqui.</p>}</section>}
      {config.showGoals && <section className="retrospective-story-section"><span className="eyebrow">PLANOS QUE VIRARAM MEMÓRIA</span><h2>{stats.achievedGoals} de {stats.totalGoals} metas concluídas</h2><p>Metas registradas em {year}.</p></section>}
      <section className="retrospective-final"><span className="eyebrow">O MELHOR AINDA ESTÁ POR VIR</span><h2>{topMoment ? `“${topMoment.title}”` : 'Toda experiência conta.'}</h2><p>{topMoment ? (topMoment.rating ? `Uma das experiências mais bem avaliadas de ${year}.` : `Uma memória registrada em ${year}.`) : 'Continue registrando suas histórias para construir sua retrospectiva.'}</p><Link href="/experiences/new" className="secondary-button">Registrar outra memória ↗</Link></section>
    </>}
  </section>;
}
