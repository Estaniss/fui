'use client';

import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import type { EventKind, Goal } from '@/domain/schemas';
import { fuiRepository } from '@/data/indexedDbRepo';

const kinds: Array<{ value: EventKind; label: string }> = [
  { value: 'music', label: 'Show / música' }, { value: 'theater', label: 'Teatro' },
  { value: 'musical', label: 'Musical' }, { value: 'comedy', label: 'Comédia' },
  { value: 'cinema', label: 'Cinema' }, { value: 'exhibition', label: 'Exposição' },
  { value: 'sports', label: 'Esporte' }, { value: 'other', label: 'Outro' },
];
const kindLabel = (kind: EventKind) => kinds.find((item) => item.value === kind)?.label ?? 'Experiência';
const formatDate = (value?: string) => value ? new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${value.slice(0, 10)}T12:00:00Z`)) : 'Sem data definida';
const today = () => { const date = new Date(); const offset = date.getTimezoneOffset(); return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10); };

export function GoalCollection() {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [name, setName] = useState('');
  const [kind, setKind] = useState<EventKind>('music');
  const [when, setWhen] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<'open' | 'achieved' | 'all'>('open');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const result = await fuiRepository.getAll('goals');
      setGoals(result.sort((a, b) => Number(a.achieved) - Number(b.achieved) || (a.when ?? '9999').localeCompare(b.when ?? '9999') || b.createdAt.localeCompare(a.createdAt)));
    } catch { setError('Não foi possível carregar suas metas.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  const visibleGoals = useMemo(() => goals.filter((goal) => filter === 'all' || (filter === 'achieved' ? goal.achieved : !goal.achieved)), [filter, goals]);
  const pendingCount = goals.filter((goal) => !goal.achieved).length;
  const achievedCount = goals.length - pendingCount;

  async function createGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) { setError('Escreva o que você quer viver ou conhecer.'); return; }
    setSaving(true); setError('');
    const now = new Date().toISOString();
    const goal: Goal = { id: crypto.randomUUID(), name: name.trim(), kind, when: when || undefined, achieved: false, createdAt: now, updatedAt: now };
    try {
      await fuiRepository.put('goals', goal);
      setGoals((current) => [...current, goal].sort((a, b) => (a.when ?? '9999').localeCompare(b.when ?? '9999')));
      setName(''); setWhen(''); setKind('music'); setShowForm(false);
    } catch { setError('Não foi possível salvar a meta. Tente novamente.'); }
    finally { setSaving(false); }
  }

  async function toggleGoal(goal: Goal) {
    const updated: Goal = { ...goal, achieved: !goal.achieved, achievedAt: !goal.achieved ? new Date().toISOString() : undefined, updatedAt: new Date().toISOString() };
    try { await fuiRepository.put('goals', updated); setGoals((current) => current.map((item) => item.id === goal.id ? updated : item)); }
    catch { setError('Não foi possível atualizar essa meta.'); }
  }

  async function removeGoal(goal: Goal) {
    if (!window.confirm(`Excluir a meta “${goal.name}”?`)) return;
    try { await fuiRepository.delete('goals', goal.id); setGoals((current) => current.filter((item) => item.id !== goal.id)); }
    catch { setError('Não foi possível excluir essa meta.'); }
  }

  return <section className="planning-page goal-page">
    <header className="planning-heading"><div><span className="eyebrow">FUI! · SUA LISTA DE DESEJOS</span><h1>Metas<span>!</span></h1><p>Os próximos palcos, lugares e experiências que você quer viver.</p></div><button className="primary-button" type="button" onClick={() => setShowForm((value) => !value)}>{showForm ? 'Fechar formulário' : '＋ Nova meta'}</button></header>
    <div className="goal-summary" aria-label="Resumo das metas"><div><strong>{pendingCount}</strong><span>Na lista</span></div><div><strong>{achievedCount}</strong><span>Realizadas</span></div><div><strong>{goals.length}</strong><span>Total de metas</span></div></div>
    {showForm && <form className="planning-form" onSubmit={createGoal}>
      <div className="planning-form-heading"><div><span className="eyebrow">UM PLANO COMEÇA COM UMA IDEIA</span><h2>O que você quer fazer?</h2></div><button className="icon-button" type="button" onClick={() => setShowForm(false)} aria-label="Fechar formulário">×</button></div>
      <label className="planning-field planning-field-wide">Experiência desejada<input value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex.: Ver minha banda favorita ao vivo" maxLength={100} required /></label>
      <div className="planning-form-row"><label className="planning-field">Categoria<select value={kind} onChange={(event) => setKind(event.target.value as EventKind)}>{kinds.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}</select></label><label className="planning-field">Quando pretende realizar?<input type="date" value={when} min={today()} onChange={(event) => setWhen(event.target.value)} /></label></div>
      <div className="planning-form-actions"><button className="primary-button" type="submit" disabled={saving}>{saving ? 'Salvando…' : 'Salvar meta'}</button><button className="secondary-button" type="button" onClick={() => setShowForm(false)}>Cancelar</button></div>
    </form>}
    {error && <p className="planning-error" role="alert">{error}</p>}
    <div className="planning-toolbar"><div className="planning-tabs" aria-label="Filtrar metas"><button type="button" className={filter === 'open' ? 'is-active' : ''} onClick={() => setFilter('open')}>Na lista</button><button type="button" className={filter === 'achieved' ? 'is-active' : ''} onClick={() => setFilter('achieved')}>Realizadas</button><button type="button" className={filter === 'all' ? 'is-active' : ''} onClick={() => setFilter('all')}>Todas</button></div><span>{visibleGoals.length} {visibleGoals.length === 1 ? 'META' : 'METAS'}</span></div>
    {loading ? <div className="planning-loading" aria-busy="true">Carregando suas metas…</div> : visibleGoals.length === 0 ? <div className="planning-empty"><span aria-hidden="true">✳</span><h2>{filter === 'achieved' ? 'Ainda não tem meta realizada.' : filter === 'all' ? 'Sua lista começa aqui.' : 'Que tal planejar a próxima experiência?'}</h2><p>{filter === 'achieved' ? 'Quando você realizar uma meta, marque aqui para guardar essa conquista.' : 'Adicione artistas, espetáculos e lugares que gostaria de conhecer. Suas metas ficam salvas neste dispositivo.'}</p>{filter !== 'achieved' && <button className="secondary-button" type="button" onClick={() => setShowForm(true)}>＋ Adicionar primeira meta</button>}</div> : <div className="goal-list">{visibleGoals.map((goal) => <article className={`goal-item${goal.achieved ? ' is-achieved' : ''}`} key={goal.id}><button className="goal-check" type="button" onClick={() => void toggleGoal(goal)} aria-label={goal.achieved ? `Reabrir meta ${goal.name}` : `Marcar ${goal.name} como realizada`} aria-pressed={goal.achieved}>{goal.achieved ? '✓' : ''}</button><div className="goal-item-copy"><div className="goal-item-meta"><span>{kindLabel(goal.kind)}</span><span>{goal.achieved ? `Realizada em ${formatDate(goal.achievedAt)}` : formatDate(goal.when)}</span></div><h2>{goal.name}</h2></div><span className={`goal-status${goal.achieved ? ' done' : ''}`}>{goal.achieved ? 'Conquistada' : 'Na lista'}</span><button className="goal-remove" type="button" onClick={() => void removeGoal(goal)} aria-label={`Excluir meta ${goal.name}`}>Excluir</button></article>)}</div>}
  </section>;
}
