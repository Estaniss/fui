import Link from 'next/link';

export default function ShowsPage() {
  return (
    <section className="shows-page">
      <div className="page-heading"><div><span className="eyebrow">SEU ACERVO</span><h1>Meus shows<span>!</span></h1><p>Uma coleção de noites que merecem ser lembradas.</p></div><button type="button" className="primary-button" disabled title="O cadastro será implementado na Fase 3"><span aria-hidden="true">＋</span> Adicionar experiência</button></div>
      <div className="collection-toolbar"><div className="year-filter"><span className="filter-dot" /> Todos os anos <span className="chevron">⌄</span></div><span className="collection-count">0 EXPERIÊNCIAS</span></div>
      <div className="empty-collection"><div className="ticket-art" aria-hidden="true"><div className="ticket-art-top"><span>FUI!</span><span>✳</span></div><div className="ticket-art-lines"><i /><i /><i /></div><div className="ticket-art-check">✓</div></div><span className="eyebrow lime-eyebrow">O PRIMEIRO CAPÍTULO COMEÇA AQUI</span><h2>Ainda não tem história<br />por aqui.</h2><p>Seu próximo show pode ser o primeiro ingresso da coleção. Guarde a data, o artista e aquela sensação que não cabe em uma foto.</p><span className="empty-hint">SEU ACERVO É PRIVADO E FICA NESTE DISPOSITIVO.</span></div>
      <div className="phase-note"><span className="phase-note-mark">01</span><div><strong>Fundação pronta para receber suas memórias.</strong><p>Cadastro, cartões colecionáveis e galeria entram nas próximas fases.</p></div><Link href="/artists">Conhecer a estrutura de artistas <span>↗</span></Link></div>
    </section>
  );
}
