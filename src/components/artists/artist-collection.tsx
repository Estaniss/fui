'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { Artist } from '@/domain/schemas';
import { fuiRepository } from '@/data/indexedDbRepo';

type ArtistDraft = { name: string; genres: string; bio: string; spotify: string; instagram: string; youtube: string; website: string };
const emptyDraft: ArtistDraft = { name: '', genres: '', bio: '', spotify: '', instagram: '', youtube: '', website: '' };

export function ArtistCollection() {
  const [artists, setArtists] = useState<Artist[]>([]);
  const [draft, setDraft] = useState<ArtistDraft>(emptyDraft);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try { setArtists((await fuiRepository.getAll('artists')).sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))); }
    catch { setError('Não foi possível carregar seus artistas.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.name.trim()) { setError('Informe o nome do artista.'); return; }
    setSaving(true); setError('');
    try {
      const now = new Date().toISOString();
      const name = draft.name.trim();
      const normalizedName = name.toLocaleLowerCase('pt-BR');
      const duplicate = artists.some((artist) => artist.normalizedName === normalizedName);
      if (duplicate) { setError('Esse artista já está cadastrado.'); return; }
      const artist: Artist = {
        id: crypto.randomUUID(), name, normalizedName,
        genres: draft.genres.split(',').map((genre) => genre.trim()).filter(Boolean),
        ...(draft.bio.trim() ? { bio: draft.bio.trim() } : {}),
        links: Object.fromEntries(Object.entries({ spotify: draft.spotify, instagram: draft.instagram, youtube: draft.youtube, website: draft.website }).filter(([, value]) => value.trim()).map(([key, value]) => [key, value.trim()])) as Artist['links'],
        createdAt: now, updatedAt: now,
      };
      await fuiRepository.put('artists', artist);
      setDraft(emptyDraft); setCreating(false); await load();
    } catch { setError('Não foi possível salvar o artista.'); }
    finally { setSaving(false); }
  }

  const filtered = artists.filter((artist) => `${artist.name} ${artist.genres.join(' ')}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')));
  return <section className="artist-page">
    <div className="page-heading"><div><span className="eyebrow">SEU ELENCO DE MEMÓRIAS</span><h1>Artistas<span>!</span></h1><p>As vozes, bandas e pessoas que marcaram suas experiências.</p></div><button className="primary-button" type="button" onClick={() => { setCreating((value) => !value); setError(''); }}>＋ Adicionar artista</button></div>
    {creating && <form className="artist-form" onSubmit={create}><div className="artist-form-heading"><div><span className="eyebrow">NOVO PERFIL</span><h2>Quem entrou para sua história?</h2></div><button type="button" className="icon-button" aria-label="Fechar formulário" onClick={() => { setCreating(false); setError(''); }}>×</button></div><div className="form-fields"><label className="field">Nome do artista<input autoFocus value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} placeholder="Nome artístico ou banda" maxLength={100} /></label><label className="field">Gêneros musicais<input value={draft.genres} onChange={(event) => setDraft({ ...draft, genres: event.target.value })} placeholder="Pop, rock, samba..." /></label><label className="field field-wide">Biografia<textarea value={draft.bio} onChange={(event) => setDraft({ ...draft, bio: event.target.value })} placeholder="O que você gostaria de lembrar sobre esse artista?" maxLength={1200} /></label><label className="field">Spotify<input type="url" value={draft.spotify} onChange={(event) => setDraft({ ...draft, spotify: event.target.value })} placeholder="https://open.spotify.com/..." /></label><label className="field">Instagram<input type="url" value={draft.instagram} onChange={(event) => setDraft({ ...draft, instagram: event.target.value })} placeholder="https://instagram.com/..." /></label><label className="field">YouTube<input type="url" value={draft.youtube} onChange={(event) => setDraft({ ...draft, youtube: event.target.value })} placeholder="https://youtube.com/..." /></label><label className="field">Site oficial<input type="url" value={draft.website} onChange={(event) => setDraft({ ...draft, website: event.target.value })} placeholder="https://..." /></label></div>{error && <p className="form-error" role="alert">{error}</p>}<div className="form-actions"><button type="button" className="secondary-button" onClick={() => setCreating(false)}>Cancelar</button><button className="primary-button" type="submit" disabled={saving}>{saving ? 'Salvando...' : 'Salvar artista'}</button></div></form>}
    <div className="artist-toolbar"><label className="artist-search"><span aria-hidden="true">⌕</span><input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar artista ou gênero" aria-label="Buscar artista ou gênero" /></label><span className="collection-count">{artists.length} {artists.length === 1 ? 'ARTISTA' : 'ARTISTAS'}</span></div>
    {loading ? <div className="artist-loading" role="status">Carregando artistas...</div> : error && !creating ? <div className="collection-empty" role="alert"><p>{error}</p><button className="secondary-button" onClick={() => void load()}>Tentar novamente</button></div> : filtered.length === 0 ? <div className="artist-empty"><span aria-hidden="true">◉</span><h2>{artists.length ? 'Nenhum artista encontrado.' : 'Sua coleção começa com quem faz a música.'}</h2><p>{artists.length ? 'Experimente outro nome ou gênero.' : 'Cadastre artistas para acompanhar suas apresentações e memórias.'}</p>{!artists.length && <button className="primary-button" onClick={() => setCreating(true)}>＋ Cadastrar primeiro artista</button>}</div> : <div className="artist-grid">{filtered.map((artist) => <Link className="artist-card" href={`/artists/${artist.id}`} key={artist.id}><div className="artist-avatar">{artist.photo?.dataUrl ? <img src={artist.photo.dataUrl} alt="" /> : <span>{artist.name.trim().charAt(0).toLocaleUpperCase('pt-BR')}</span>}</div><div className="artist-card-copy"><h2>{artist.name}</h2><p>{artist.genres.length ? artist.genres.join(' · ') : 'Artista da sua coleção'}</p></div><span className="artist-card-arrow" aria-hidden="true">↗</span></Link>)}</div>}
  </section>;
}
