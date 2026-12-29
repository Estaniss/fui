'use client';

import Link from 'next/link';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import type { Artist, Show } from '@/domain/schemas';
import { fuiRepository } from '@/data/indexedDbRepo';
import { compressImage } from '@/media/imageCompressor';

type Draft = { name: string; genres: string; bio: string; spotify: string; instagram: string; youtube: string; website: string };
const toDraft = (artist: Artist): Draft => ({ name: artist.name, genres: artist.genres.join(', '), bio: artist.bio ?? '', spotify: artist.links.spotify ?? '', instagram: artist.links.instagram ?? '', youtube: artist.links.youtube ?? '', website: artist.links.website ?? '' });

async function imageToDataUrl(file: File): Promise<string> {
  const blob = await compressImage(file, { maxDimension: 1000, quality: 0.82 });
  return await new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Falha ao ler imagem.')); reader.onerror = () => reject(new Error('Falha ao ler imagem.')); reader.readAsDataURL(blob); });
}

export function ArtistProfile({ id }: { id: string }) {
  const router = useRouter();
  const [artist, setArtist] = useState<Artist>();
  const [shows, setShows] = useState<Show[]>([]);
  const [draft, setDraft] = useState<Draft>();
  const [editing, setEditing] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    void (async () => {
      const [foundArtist, allShows] = await Promise.all([fuiRepository.get('artists', id), fuiRepository.getAll('shows')]);
      if (!active) return;
      if (foundArtist) { setArtist(foundArtist); setDraft(toDraft(foundArtist)); setShows(allShows.filter((show) => show.artistIds.includes(id)).sort((a, b) => b.startsAt.localeCompare(a.startsAt))); }
      else setError('Artista não encontrado.');
      setLoading(false);
    })().catch(() => { if (active) { setError('Não foi possível carregar o perfil.'); setLoading(false); } });
    return () => { active = false; };
  }, [id]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!artist || !draft?.name.trim()) { setError('Informe o nome do artista.'); return; }
    setSaving(true); setError('');
    try {
      const normalizedName = draft.name.trim().toLocaleLowerCase('pt-BR');
      const duplicate = (await fuiRepository.getAll('artists')).some((item) => item.id !== id && item.normalizedName === normalizedName);
      if (duplicate) { setError('Já existe outro artista com esse nome.'); return; }
      const updated: Artist = { ...artist, name: draft.name.trim(), normalizedName, genres: draft.genres.split(',').map((value) => value.trim()).filter(Boolean), ...(draft.bio.trim() ? { bio: draft.bio.trim() } : { bio: undefined }), links: { spotify: draft.spotify.trim() || undefined, instagram: draft.instagram.trim() || undefined, youtube: draft.youtube.trim() || undefined, website: draft.website.trim() || undefined }, updatedAt: new Date().toISOString() };
      await fuiRepository.put('artists', updated); setArtist(updated); setEditing(false);
    } catch { setError('Não foi possível salvar as alterações.'); }
    finally { setSaving(false); }
  }

  async function updatePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !artist) return;
    try {
      const dataUrl = await imageToDataUrl(file);
      const updated: Artist = { ...artist, photo: { id: crypto.randomUUID(), kind: 'image', name: file.name, mimeType: 'image/jpeg', sizeBytes: Math.round(dataUrl.length * 0.75), storage: 'inline', dataUrl, createdAt: new Date().toISOString() }, updatedAt: new Date().toISOString() };
      await fuiRepository.put('artists', updated); setArtist(updated);
    } catch { setError('Não foi possível processar essa imagem.'); }
    finally { event.target.value = ''; }
  }

  async function remove() {
    if (!artist || !window.confirm('Excluir o perfil deste artista? As experiências cadastradas serão preservadas.')) return;
    await fuiRepository.delete('artists', id); router.push('/artists'); router.refresh();
  }

  if (loading) return <div className="experience-loading" role="status">Abrindo perfil...</div>;
  if (!artist || !draft) return <section className="collection-empty"><h1>Não encontramos esse artista.</h1><p>{error}</p><Link className="secondary-button" href="/artists">Voltar para artistas</Link></section>;
  return <section className="artist-profile-page"><Link className="back-link" href="/artists">← Voltar para artistas</Link><header className="artist-profile-hero"><div className="artist-profile-avatar">{artist.photo?.dataUrl ? <img src={artist.photo.dataUrl} alt={`Foto de ${artist.name}`} /> : <span>{artist.name.charAt(0).toLocaleUpperCase('pt-BR')}</span>}<label className="photo-change">Alterar foto<input type="file" accept="image/*" onChange={(event) => void updatePhoto(event)} /></label></div><div className="artist-profile-heading"><span className="eyebrow">ARTISTA DA SUA COLEÇÃO</span><h1>{artist.name}<span>!</span></h1><p>{artist.genres.length ? artist.genres.join(' · ') : 'Adicione gêneros para completar este perfil.'}</p><div className="artist-profile-actions"><button className="primary-button" onClick={() => { setEditing((value) => !value); setError(''); }}>{editing ? 'Fechar edição' : 'Editar perfil'}</button><button className="danger-button" onClick={() => void remove()}>Excluir artista</button></div></div></header>
    {error && <p className="form-error" role="alert">{error}</p>}
    {editing && <form className="artist-form artist-edit-form" onSubmit={save}><div className="form-fields"><label className="field">Nome<input value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} required /></label><label className="field">Gêneros<input value={draft.genres} onChange={(event) => setDraft({ ...draft, genres: event.target.value })} placeholder="Pop, rock, samba..." /></label><label className="field field-wide">Biografia<textarea value={draft.bio} onChange={(event) => setDraft({ ...draft, bio: event.target.value })} /></label><label className="field">Spotify<input type="url" value={draft.spotify} onChange={(event) => setDraft({ ...draft, spotify: event.target.value })} /></label><label className="field">Instagram<input type="url" value={draft.instagram} onChange={(event) => setDraft({ ...draft, instagram: event.target.value })} /></label><label className="field">YouTube<input type="url" value={draft.youtube} onChange={(event) => setDraft({ ...draft, youtube: event.target.value })} /></label><label className="field">Site<input type="url" value={draft.website} onChange={(event) => setDraft({ ...draft, website: event.target.value })} /></label></div><div className="form-actions"><button type="button" className="secondary-button" onClick={() => { setDraft(toDraft(artist)); setEditing(false); }}>Cancelar</button><button className="primary-button" disabled={saving}>{saving ? 'Salvando...' : 'Salvar perfil'}</button></div></form>}
    {artist.bio && !editing && <section className="artist-bio"><span className="eyebrow">SOBRE</span><p>{artist.bio}</p></section>}
    <section className="artist-links-section"><span className="eyebrow">ENCONTRE O ARTISTA</span><div className="artist-external-links">{Object.entries({ Spotify: artist.links.spotify, Instagram: artist.links.instagram, YouTube: artist.links.youtube, 'Site oficial': artist.links.website }).filter((entry): entry is [string, string] => Boolean(entry[1])).map(([label, url]) => <a href={url} key={label} target="_blank" rel="noreferrer">{label} ↗</a>)}{!Object.values(artist.links).some(Boolean) && <p>Adicione links ao editar o perfil.</p>}</div></section>
    <section className="artist-history"><div className="section-heading"><div><span className="eyebrow">MEMÓRIAS COMPARTILHADAS</span><h2>Shows na sua coleção</h2></div><span className="collection-count">{shows.length} {shows.length === 1 ? 'SHOW' : 'SHOWS'}</span></div>{shows.length ? <div className="artist-show-list">{shows.map((show) => <Link href={`/experiences/${show.id}`} key={show.id}><span className="artist-show-date">{new Date(show.startsAt).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' })}</span><strong>{show.title}</strong><span>{show.city}</span><b aria-hidden="true">↗</b></Link>)}</div> : <div className="artist-empty artist-empty-compact"><h3>Ainda não há shows com este artista.</h3><p>Ao registrar um show, informe este nome para conectar a experiência ao perfil.</p><Link className="secondary-button" href="/experiences/new">Registrar show</Link></div>}</section>
  </section>;
}
