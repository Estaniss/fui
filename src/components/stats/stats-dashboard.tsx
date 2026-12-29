'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { fuiRepository } from '@/data/indexedDbRepo';
import type { Artist, EventExperience, Goal, Show } from '@/domain/schemas';
import { calculateAnnualStatistics, formatCurrencyFromCents } from '@/domain/statistics';

type Data = { shows: Show[]; events: EventExperience[]; goals: Goal[]; artists: Artist[] };
const EMPTY: Data = { shows: [], events: [], goals: [], artists: [] };

export function StatsDashboard() {
  const [data, setData] = useState<Data>(EMPTY);
  const [year, setYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      fuiRepository.getAll('shows'), fuiRepository.getAll('events'),
      fuiRepository.getAll('goals'), fuiRepository.getAll('artists'),
    ]).then(([shows, events, goals, artists]) => {
      if (active) setData({ shows, events, goals, artists });
    }).catch(() => { if (active) setError('Não foi possível carregar suas estatísticas.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const years = useMemo(() => {
    const values = new Set<number>([new Date().getFullYear()]);
    [...data.shows, ...data.events].forEach((item) => values.add(new Date(item.startsAt).getFullYear()));
    data.goals.forEach((goal) => values.add(new Date(goal.achievedAt ?? goal.createdAt).getFullYear()));
    return [...values].filter(Number.isFinite).sort((a, b) => b - a);
  }, [data]);
  const stats = useMemo(() => calculateAnnualStatistics(year, data.shows, data.events, data.goals), [data, year]);
  const maxMonth = Math.max(1, ...stats.monthly.map((item) => item.count));
  const artistNames = useMemo(() => new Map(data.artists.map((artist) => [artist.id, artist.name])), [data.artists]);

  return <section className="stats-page">
    <div className="page-heading stats-heading">
      <div><span className="eyebrow">SEU ANO EM EXPERIÊNCIAS</span><h1>Estatísticas<span>!</span></h1><p>Os números por trás dos momentos que merecem replay.</p></div>
      <label className="stats-year-select">ANO<select value={year} onChange={(event) => setYear(Number(event.target.value))}>{years.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
    </div>

    {error && <p className="stats-error" role="alert">{error}</p>}
    {loading ? <div className="stats-loading" role="status">Organizando suas memórias…</div> : <>
      <div className="stats-metrics">
        <article className="stats-metric stats-metric-main"><span>EXPERIÊNCIAS REGISTRADAS</span><strong>{stats.totalExperiences}</strong><small>{stats.shows} shows · {stats.events} outros eventos</small></article>
        <article className="stats-metric"><span>AVALIAÇÃO MÉDIA</span><strong>{stats.averageRating === null ? '—' : `${stats.averageRating}/5`}</strong><small>{stats.ratedExperiences} experiências avaliadas</small></article>
        <article className="stats-metric"><span>INGRESSOS PAGOS</span><strong>{stats.paidTickets}</strong><small>{stats.freeTickets} gratuitos registrados</small></article>
        <article className="stats-metric"><span>VALOR REGISTRADO</span><strong>{formatCurrencyFromCents(stats.totalSpentInCents)}</strong><small>Somente ingressos com valor informado</small></article>
      </div>

      <div className="stats-content-grid">
        <section className="stats-panel stats-monthly-panel">
          <div className="stats-panel-heading"><div><span className="eyebrow">RITMO DO ANO</span><h2>Quando você saiu mais?</h2></div><strong>{stats.totalExperiences} no total</strong></div>
          {stats.totalExperiences ? <div className="stats-monthly-chart" role="img" aria-label={`Experiências por mês em ${year}: ${stats.monthly.map((item) => `${item.label}: ${item.count}`).join(', ')}`}>
            {stats.monthly.map((item) => <div className="stats-month-column" key={item.month}><span className="stats-month-value">{item.count || ''}</span><div className="stats-month-track"><i style={{ height: `${Math.max(item.count ? 8 : 2, (item.count / maxMonth) * 100)}%` }} /></div><span className="stats-month-label">{item.label}</span></div>)}
          </div> : <div className="stats-empty-chart">Registre experiências para visualizar seu ritmo ao longo do ano.</div>}
        </section>

        <section className="stats-panel stats-ranking-panel">
          <div className="stats-panel-heading"><div><span className="eyebrow">SEU REPERTÓRIO</span><h2>Artistas mais vistos</h2></div></div>
          {stats.artists.length ? <ol className="stats-ranking-list">{stats.artists.slice(0, 5).map((item, index) => <li key={item.value}><span className="stats-ranking-position">0{index + 1}</span><span className="stats-ranking-name">{artistNames.get(item.value) ?? 'Artista não encontrado'}</span><strong>{item.count} {item.count === 1 ? 'show' : 'shows'}</strong></li>)}</ol> : <p className="stats-empty-copy">Seus shows registrados vão revelar quem mais marcou presença.</p>}
        </section>

        <section className="stats-panel">
          <div className="stats-panel-heading"><div><span className="eyebrow">GOSTOS E DESCOBERTAS</span><h2>Gêneros em destaque</h2></div></div>
          {stats.genres.length ? <div className="stats-chip-list">{stats.genres.slice(0, 8).map((item) => <span key={item.value}>{item.value}<strong>{item.count}</strong></span>)}</div> : <p className="stats-empty-copy">Os gêneros aparecem quando você registra seus shows e eventos.</p>}
        </section>

        <section className="stats-panel">
          <div className="stats-panel-heading"><div><span className="eyebrow">MAPA DE MEMÓRIAS</span><h2>Cidades que entraram na história</h2></div></div>
          {stats.cities.length ? <ol className="stats-city-list">{stats.cities.slice(0, 4).map((item, index) => <li key={item.value}><span>{item.value || 'Cidade não informada'}</span><strong>{item.count}</strong><i style={{ width: `${(item.count / stats.cities[0].count) * 100}%` }} /></li>)}</ol> : <p className="stats-empty-copy">As cidades das suas experiências serão reunidas aqui.</p>}
        </section>
      </div>

      <section className="stats-goals-strip"><div><span className="eyebrow">PLANOS QUE VIRARAM MEMÓRIA</span><h2>{stats.achievedGoals} de {stats.totalGoals} metas concluídas</h2><p>Metas criadas ou concluídas em {year}.</p></div><div className="stats-goal-progress" role="progressbar" aria-label="Metas concluídas" aria-valuemin={0} aria-valuemax={100} aria-valuenow={stats.totalGoals ? Math.round((stats.achievedGoals / stats.totalGoals) * 100) : 0}><i style={{ width: `${stats.totalGoals ? (stats.achievedGoals / stats.totalGoals) * 100 : 0}%` }} /></div><Link href="/goals">Ver minhas metas ↗</Link></section>

      <section className="stats-retrospective-cta"><div><span className="eyebrow">UMA HISTÓRIA PARA REVER</span><h2>Seu {year}, em uma retrospectiva.</h2><p>Relembre os lugares, os artistas e os momentos que fizeram parte do seu ano.</p></div><Link className="primary-button" href={`/retrospective/${year}`}>Abrir retrospectiva <span>↗</span></Link></section>
    </>}
  </section>;
}
