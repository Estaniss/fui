export default async function RetrospectivePage({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  return <section className="placeholder-page"><span className="eyebrow">FUI! · MEMÓRIAS EM NÚMEROS</span><h1>Retrospectiva <span>{year}</span></h1><p>Uma forma especial de revisitar tudo o que você viveu.</p><div className="placeholder-rule"><span>DISPONÍVEL APÓS A FASE 7</span><i /></div></section>;
}
