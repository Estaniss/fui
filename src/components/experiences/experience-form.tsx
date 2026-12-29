'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { EventExperience, EventKind, Show, TicketCardModel } from '@/domain/schemas';
import { fuiRepository } from '@/data/indexedDbRepo';

type ExperienceType = 'show' | 'event';
type FormState = {
  type: ExperienceType;
  title: string;
  artist: string;
  kind: Exclude<EventKind, 'music'>;
  venue: string;
  city: string;
  country: string;
  startsAt: string;
  endsAt: string;
  price: string;
  sector: string;
  payment: 'paid' | 'free';
  companions: string;
  notes: string;
  genre: string;
  cardModel: TicketCardModel;
};

const initialState: FormState = {
  type: 'show', title: '', artist: '', kind: 'theater', venue: '', city: '', country: 'Brasil',
  startsAt: '', endsAt: '', price: '', sector: '', payment: 'paid', companions: '', notes: '', genre: '', cardModel: 'poster',
};

const eventKinds: Array<{ value: Exclude<EventKind, 'music'>; label: string }> = [
  { value: 'theater', label: 'Teatro' }, { value: 'musical', label: 'Musical' }, { value: 'comedy', label: 'Comédia' },
  { value: 'cinema', label: 'Cinema' }, { value: 'exhibition', label: 'Exposição' }, { value: 'sports', label: 'Esporte' }, { value: 'other', label: 'Outro' },
];

function toLocalInput(value?: string) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 16);
}

function localIso(value: string) { return new Date(value).toISOString(); }

export function ExperienceForm({ experienceId, initialType = 'show' }: { experienceId?: string; initialType?: ExperienceType }) {
  const router = useRouter();
  const [form, setForm] = useState<FormState>(() => ({ ...initialState, type: initialType }));
  const [loading, setLoading] = useState(Boolean(experienceId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!experienceId) return;
    let active = true;
    void (async () => {
      const show = await fuiRepository.get('shows', experienceId);
      const event = show ? undefined : await fuiRepository.get('events', experienceId);
      if (!active) return;
      if (!show && !event) { setError('Não encontramos essa experiência.'); setLoading(false); return; }
      if (show) {
        const artist = (await fuiRepository.getAll('artists')).find((item) => item.id === show.artistIds[0]);
        const venue = await fuiRepository.get('venues', show.venueId);
        setForm({ ...initialState, type: 'show', title: show.title, artist: artist?.name ?? '', venue: venue?.name ?? '', city: show.city, country: show.country,
          startsAt: toLocalInput(show.startsAt), endsAt: toLocalInput(show.endsAt), price: show.ticket?.amountInCents ? String(show.ticket.amountInCents / 100) : '',
          sector: show.ticket?.sector ?? '', payment: show.ticket?.payment ?? 'paid', companions: show.companionNames.join(', '), notes: show.personalNotes ?? '', genre: show.genres.join(', '), cardModel: show.cardModel });
      } else if (event) {
        const venue = event.venueId ? await fuiRepository.get('venues', event.venueId) : undefined;
        setForm({ ...initialState, type: 'event', title: event.title, kind: event.kind, venue: venue?.name ?? '', city: event.city, country: event.country,
          startsAt: toLocalInput(event.startsAt), endsAt: toLocalInput(event.endsAt), payment: event.ticket?.payment ?? 'paid',
          price: event.ticket?.amountInCents ? String(event.ticket.amountInCents / 100) : '', sector: event.ticket?.sector ?? '', companions: event.castOrPerformers.join(', '), notes: event.personalNotes ?? '' });
      }
      setLoading(false);
    })().catch(() => { if (active) { setError('Não foi possível carregar os dados.'); setLoading(false); } });
    return () => { active = false; };
  }, [experienceId]);

  function update<K extends keyof FormState>(key: K, value: FormState[K]) { setForm((current) => ({ ...current, [key]: value })); }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    if (!form.title.trim() || !form.city.trim() || !form.startsAt) { setError('Preencha o título, a cidade e a data da experiência.'); return; }
    if (form.type === 'show' && !form.artist.trim()) { setError('Informe o artista ou banda do show.'); return; }
    if (form.endsAt && new Date(form.endsAt) < new Date(form.startsAt)) { setError('O término não pode ser anterior ao início.'); return; }
    const amount = form.price.trim() ? Number(form.price.replace(',', '.')) : 0;
    if (form.payment === 'paid' && (!Number.isFinite(amount) || amount < 0)) { setError('Informe um valor válido para o ingresso.'); return; }
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const id = experienceId ?? crypto.randomUUID();
      const ticket = { payment: form.payment, ...(form.payment === 'paid' && form.price.trim() ? { amountInCents: Math.round(amount * 100) } : {}), ...(form.sector.trim() ? { sector: form.sector.trim() } : {}) } as const;
      const venueName = form.venue.trim() || (form.type === 'show' ? 'Local não informado' : '');
      let venueId: string | undefined;
      if (venueName) {
        const venues = await fuiRepository.getAll('venues');
        const existing = venues.find((item) => item.name.toLocaleLowerCase('pt-BR') === venueName.toLocaleLowerCase('pt-BR') && item.city.toLocaleLowerCase('pt-BR') === form.city.trim().toLocaleLowerCase('pt-BR'));
        venueId = existing?.id ?? crypto.randomUUID();
        if (!existing) await fuiRepository.put('venues', { id: venueId, name: venueName, normalizedName: venueName.toLocaleLowerCase('pt-BR'), city: form.city.trim(), country: form.country.trim() || 'Brasil', createdAt: now, updatedAt: now });
      }
      if (form.type === 'show') {
        const artistName = form.artist.trim();
        const artists = await fuiRepository.getAll('artists');
        const existingArtist = artists.find((item) => item.normalizedName === artistName.toLocaleLowerCase('pt-BR'));
        const artistId = existingArtist?.id ?? crypto.randomUUID();
        if (!existingArtist) await fuiRepository.put('artists', { id: artistId, name: artistName, normalizedName: artistName.toLocaleLowerCase('pt-BR'), genres: form.genre.split(',').map((item) => item.trim()).filter(Boolean), links: {}, createdAt: now, updatedAt: now });
        const previous = experienceId ? await fuiRepository.get('shows', experienceId) : undefined;
        const show: Show = { id, title: form.title.trim(), artistIds: [artistId], venueId: venueId ?? `venue-${id}`, city: form.city.trim(), country: form.country.trim() || 'Brasil', startsAt: localIso(form.startsAt), ...(form.endsAt ? { endsAt: localIso(form.endsAt) } : {}), eventType: 'show', genres: form.genre.split(',').map((item) => item.trim()).filter(Boolean), ticket, companionNames: form.companions.split(',').map((item) => item.trim()).filter(Boolean), gallery: previous?.gallery ?? [], rating: previous?.rating, favoriteSongs: previous?.favoriteSongs ?? [], setlist: previous?.setlist ?? [], ...(form.notes.trim() ? { personalNotes: form.notes.trim() } : {}), cardModel: form.cardModel, imageFit: previous?.imageFit ?? 'cover', imageFocus: previous?.imageFocus ?? 'center', createdAt: previous?.createdAt ?? now, updatedAt: now };
        await fuiRepository.put('shows', show);
      } else {
        const previous = experienceId ? await fuiRepository.get('events', experienceId) : undefined;
        const experience: EventExperience = { id, title: form.title.trim(), kind: form.kind, ...(venueId ? { venueId } : {}), city: form.city.trim(), country: form.country.trim() || 'Brasil', startsAt: localIso(form.startsAt), ...(form.endsAt ? { endsAt: localIso(form.endsAt) } : {}), castOrPerformers: form.companions.split(',').map((item) => item.trim()).filter(Boolean), ticket, gallery: previous?.gallery ?? [], rating: previous?.rating, ...(form.notes.trim() ? { personalNotes: form.notes.trim() } : {}), createdAt: previous?.createdAt ?? now, updatedAt: now };
        await fuiRepository.put('events', experience);
      }
      router.push(form.type === 'show' ? '/shows' : '/events');
      router.refresh();
    } catch { setError('Não foi possível salvar. Tente novamente.'); }
    finally { setSaving(false); }
  }

  if (loading) return <div className="experience-loading" role="status">Carregando experiência…</div>;
  const isShow = form.type === 'show';

  return <section className="experience-form-page">
    <Link href={form.type === 'show' ? '/shows' : '/events'} className="back-link">← Voltar para minha coleção</Link>
    <div className="experience-form-heading"><div><span className="eyebrow">{experienceId ? 'ATUALIZE SUA MEMÓRIA' : 'UMA NOVA MEMÓRIA'}</span><h1>{experienceId ? 'Editar' : 'Registrar'} <span>experiência!</span></h1><p>Registre os detalhes e ganhe um ingresso digital para guardar.</p></div><div className="form-heading-ticket">FUI!<span>✳</span></div></div>
    <form className="experience-form" onSubmit={save}>
      <fieldset className="form-type-picker"><legend>Que experiência você quer guardar?</legend><label className={isShow ? 'selected' : ''}><input type="radio" name="type" disabled={Boolean(experienceId)} checked={isShow} onChange={() => update('type', 'show')} /> <span className="type-symbol">♫</span><span><strong>Show</strong><small>Música ao vivo, festival ou turnê</small></span></label><label className={!isShow ? 'selected' : ''}><input type="radio" name="type" disabled={Boolean(experienceId)} checked={!isShow} onChange={() => update('type', 'event')} /> <span className="type-symbol">✳</span><span><strong>Outro evento</strong><small>Teatro, cinema, esporte e mais</small></span></label></fieldset>
      <div className="form-section"><div className="form-section-title"><span>01</span><div><h2>Sobre a experiência</h2><p>O que aconteceu ou vai acontecer?</p></div></div><div className="form-fields">
        <label className="field field-wide">Nome da experiência *<input required maxLength={120} value={form.title} onChange={(e) => update('title', e.target.value)} placeholder={isShow ? 'Ex.: Turnê de despedida' : 'Ex.: O Rei Leão'} /></label>
        {isShow ? <label className="field">Artista ou banda *<input required maxLength={100} value={form.artist} onChange={(e) => update('artist', e.target.value)} placeholder="Ex.: Liniker" /></label> : <label className="field">Tipo de evento<select value={form.kind} onChange={(e) => update('kind', e.target.value as FormState['kind'])}>{eventKinds.map((kind) => <option key={kind.value} value={kind.value}>{kind.label}</option>)}</select></label>}
        {isShow && <label className="field">Gênero musical<input value={form.genre} onChange={(e) => update('genre', e.target.value)} placeholder="Pop, MPB, Rock…" /></label>}
      </div></div>
      <div className="form-section"><div className="form-section-title"><span>02</span><div><h2>Quando e onde</h2><p>Os detalhes que ajudam a reviver o momento.</p></div></div><div className="form-fields">
        <label className="field">Data e hora de início *<input required type="datetime-local" value={form.startsAt} onChange={(e) => update('startsAt', e.target.value)} /></label><label className="field">Data e hora de término<input type="datetime-local" min={form.startsAt || undefined} value={form.endsAt} onChange={(e) => update('endsAt', e.target.value)} /></label>
        <label className="field">Local / casa de eventos<input value={form.venue} onChange={(e) => update('venue', e.target.value)} placeholder="Ex.: Allianz Parque" /></label><label className="field">Cidade *<input required value={form.city} onChange={(e) => update('city', e.target.value)} placeholder="Ex.: São Paulo" /></label><label className="field">País<input value={form.country} onChange={(e) => update('country', e.target.value)} /></label>
      </div></div>
      <div className="form-section"><div className="form-section-title"><span>03</span><div><h2>Ingresso e companhia</h2><p>Informações que completam sua lembrança.</p></div></div><div className="form-fields">
        <label className="field">Ingresso<select value={form.payment} onChange={(e) => update('payment', e.target.value as FormState['payment'])}><option value="paid">Pago</option><option value="free">Gratuito</option></select></label>{form.payment === 'paid' && <label className="field">Valor pago (R$)<input inputMode="decimal" value={form.price} onChange={(e) => update('price', e.target.value)} placeholder="0,00" /></label>}<label className="field">Setor / categoria<input value={form.sector} onChange={(e) => update('sector', e.target.value)} placeholder="Pista, arquibancada…" /></label><label className="field">{isShow ? 'Com quem você foi?' : 'Artistas, elenco ou participantes'}<input value={form.companions} onChange={(e) => update('companions', e.target.value)} placeholder={isShow ? 'Separe nomes por vírgula' : 'Quem participou da experiência?'} /></label><label className="field field-wide">Memórias e observações<textarea rows={4} maxLength={2000} value={form.notes} onChange={(e) => update('notes', e.target.value)} placeholder="O que tornou esse dia especial?" /></label>
      </div></div>
      <div className="ticket-preview-wrap"><div><span className="eyebrow">SEU INGRESSO COLECIONÁVEL</span><h2>Uma lembrança que fica.</h2><p>Um ingresso digital será criado automaticamente com os dados da experiência.</p></div><div className="mini-ticket"><div className="mini-ticket-head"><strong>FUI!</strong><span>EXPERIÊNCIA Nº {experienceId ? experienceId.slice(0, 6).toUpperCase() : 'NOVO'}</span></div><div className="mini-ticket-title">{form.title.trim() || 'Sua próxima memória'}</div><div className="mini-ticket-meta">{form.artist || (isShow ? 'Artista ou banda' : eventKinds.find((kind) => kind.value === form.kind)?.label)} · {form.city || 'Sua cidade'}</div><div className="mini-ticket-foot"><span>{form.startsAt ? new Date(form.startsAt).toLocaleDateString('pt-BR') : 'DATA DO EVENTO'}</span><span>{form.payment === 'free' ? 'GRATUITO' : form.price ? `R$ ${form.price}` : 'FUI! COLLECTION'}</span></div></div></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <div className="form-actions"><Link href={form.type === 'show' ? '/shows' : '/events'} className="secondary-button">Cancelar</Link><button className="primary-button" type="submit" disabled={saving}>{saving ? 'Salvando…' : experienceId ? 'Salvar alterações' : 'Salvar experiência'} <span>↗</span></button></div>
    </form>
  </section>;
}
